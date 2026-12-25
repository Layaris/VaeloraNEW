"""Tartaruga di Giada: una testuggine vera, corazza alta a tredici placche con gli anelli della crescita, color giada lucida; pelle a squame, becco corto, zampe a colonna. Sul guscio cresce un germoglio: due foglie da piccola, un fiore da giovane, un giardinetto da grande."""
from famiglio import *
import famiglio as fa
M = sys.modules[__name__]; ST = int(sys.argv[2]); k_ = (.66, .84, 1.)[ST - 1]; TE = (1.28, 1.14, 1.04)[ST - 1]; fa.tinta = tinta
K = lambda x, y, z: V(x, y, z) * k_
TC = V(0, .166, .182)
def H(x, y, z): return (TC + V(x, y, z) * TE) * k_
def h_(p): return (p / k_ - TC) / TE
CG, RG = V(0, .094, -.012), V(.120, .100, .146) * (1 if ST > 1 else .98)               # cupola della corazza
def sul(a, b, r=1.): a, b = np.radians(a), np.radians(b); d = V(np.sin(a), np.cos(a) * np.cos(b), np.cos(a) * np.sin(b)); return CG + RG * d * r, d
PIA = [sul(0, b) for b in (64, 34, 2, -30, -60)] + [sul(43, b) for b in (54, 18, -18, -52)]      # centri delle placche: cinque in mezzo, quattro per lato
RO, SG = (.0118, .0112, .0106)[ST - 1] * k_, unita(V(.82, .14, .56)); GI, GI2, GI3, PE, PE2, PE3 = map(tinta, ('#1f6a50', '#0c3428', '#6fae84', '#4c5a34', '#2a3420', '#8b8a5a')); ACC = tinta('#7dffcf')
def volume():
    F = Forma(); t = TE; u = lambda o, c, r, k=.02, op=1, a=None: F.uovo(o, V(*c) * k_, V(*r) * k_, k * k_, op, a); f = lambda o, a, b, ra, rb, k=.02, op=1: F.fuso(o, a, b, tuple(np.broadcast_to(ra, 2) * k_), tuple(np.broadcast_to(rb, 2) * k_), k * k_, op)
    u('corpo', (0, .074, -.008), (.100, .028, .126), .02)                              # piastrone
    f('collo', K(0, .088, .085), K(0, .142, .152), .034, .028 * t, .02); f('testa', K(0, .142, .152), H(0, .000, -.004), .028 * t, .029 * t, .02); u('testa', TC + V(0, .002, 0) * t, (.0330 * t, .0290 * t, .0370 * t), .016)
    f('muso', H(0, -.004, .018), H(0, -.0075, .0390), (.0255 * t, .0210 * t), (.0150 * t, .0140 * t), .012); u('mascella', TC + V(0, -.0215, .018) * t, (.0200 * t, .0085 * t, .0250 * t), .008); u('testa', TC + V(.018, .0165, .014) * t, (.011 * t, .008 * t, .013 * t), .010)
    f('braccio_s', K(.070, .088, .078), K(.103, .056, .094), .034, .0285, .02); f('avambraccio_s', K(.103, .056, .094), K(.106, .022, .108), .0265, .0225, .014); u('mano_s', (.106, .0120, .113), (.0245, .0130, .0255), .010)
    f('coscia_s', K(.066, .084, -.090), K(.096, .052, -.112), .034, .0280, .02); f('stinco_s', K(.096, .052, -.112), K(.096, .022, -.112), .0260, .0225, .014); u('piede_s', (.096, .0120, -.106), (.0240, .0130, .0265), .010)
    f('coda1', K(0, .066, -.128), K(0, .040, -.192), .020, .0055, .02)
    # corazza: cupola tagliata sotto, orlo che sporge, placche appena gonfie
    u('guscio', CG, RG, .004); u('guscio', CG + V(0, -.006, 0), RG * [1.115, .205, 1.10], .016)
    for (c, d) in PIA: n = unita(d / RG); l = unita(np.cross(n, V(0, 0, 1) if abs(n[2]) < .9 else V(0, 1, 0))); u('guscio', c - n * .0085, (.0330, .0165, .0290), .007, 1, np.stack([l, n, np.cross(l, n)]))
    return F
TG = dict(su=(.66, .60, .55)[ST - 1], giu=(.70, .66, .62)[ST - 1], incl=.02, largo=1.08); FORMA = volume(); OC = posa_occhio(FORMA, H(.026, .0065, .0165), SG, RO, k_, .60)
def volume(): return FORMA
CI = sul(0, 4, 1.02)[0] * k_
G = [('corpo', None, K(0, .080, -.010)), ('guscio', 'corpo', K(0, .100, -.012)), ('bacino', 'corpo', K(0, .080, -.070)), ('torace', 'corpo', K(0, .080, .050)), ('collo', 'torace', K(0, .092, .090)), ('testa', 'collo', K(0, .142, .152)), ('muso', 'testa', H(0, -.004, .018)), ('mascella', 'testa', H(0, -.015, .000)), ('palpebra_s', 'testa', OC),
     ('braccio_s', 'torace', K(.074, .086, .080)), ('avambraccio_s', 'braccio_s', K(.103, .056, .094)), ('mano_s', 'avambraccio_s', K(.106, .022, .108)), ('coscia_s', 'bacino', K(.070, .082, -.092)), ('stinco_s', 'coscia_s', K(.096, .052, -.114)), ('piede_s', 'stinco_s', K(.096, .022, -.112)), ('coda1', 'bacino', K(0, .062, -.135)), ('cosa', 'guscio', CI)]
SK = Ossa(G); p_ = .0033 * k_; ASSI = (asse([(0, .150 * k_, p_)]), asse([(-.008, .235 * k_ * TE ** .3, p_)]), asse([(-.215 * k_, .262 * k_, p_)]))
def foglia(R, base, via, lung, larg, piega_=.25, tin='#4f8a2e'):
    """Foglia ovale con la costa: base, direzione, lunghezza e larghezza."""
    v = unita(np.array(via, float)); l = unita(np.cross(V(0, 1, .02), v)); s = np.cross(v, l); s = s * np.sign(s[1] + 1e-9); G_ = [[base + (v * t * lung + l * z * larg * np.sin(np.pi * min(1, t * .92 + .06)) ** .8 + s * (abs(z) * .22 * larg + piega_ * lung * (t - 1.35 * t * t))) * k_ for z in (-1, 0, 1)] for t in (0, .25, .55, .82, 1.)]; P, F = lamina(G_); R.append((P, F, 'cosa', 7, tinta(tin), False))
def pezzi(cam):
    R = occhi(OC, RO, SG) + palpebre(OC, RO, SG, TG, PE)
    for o, x0, z0, zs in (('mano_s', .106, .113, .0245), ('piede_s', .096, -.106, .0255)):                       # unghie corte e tonde
        for a in (-.75, -.25, .25, .75): d = V(np.sin(a), -.25, np.cos(a)); b = K(x0, .0105, z0) + V(np.sin(a) * .0215, -.001, np.cos(a) * zs - .003) * k_; P, F = tubo([b, b + d * .0085 * k_], V(.0052, .0018) * k_, 4); R.append((P, F, o, 3, tinta('#8d835f')))
    su_ = CI + V(0, .002, 0) * k_; h = (.030, .040, .050)[ST - 1]; cima = su_ + V(.004, h, .004) * k_; P, F = tubo([su_ - V(0, .008, 0) * k_, su_ + V(-.002, h * .5, 0) * k_, cima], V(.0036, .0028, .0020) * k_, 5); R.append((P, F, 'cosa', 7, tinta('#5c7a34'), False)); L = (.040, .046, .052)[ST - 1]
    for a, e, m in ((.5, .38, 1.), (.5 + np.pi, .30, .9)): foglia(R, cima, (np.cos(a), e, np.sin(a)), L * m, L * .30)
    if ST > 1:                                                                         # un fiore chiaro e altre foglie basse
        for a, m in ((2.2, .85), (4.6, .95), (5.7, .7)) + (((1.2, .9), (3.4, .8)) if ST == 3 else ()): foglia(R, su_ + V(0, .004, 0) * k_, (np.cos(a), .34, np.sin(a)), L * m, L * .27, .30, '#3f7a34')
        fi = [(cima + V(.002, .012, .002) * k_, 1.)] + ([(su_ + V(-.034, .020, .020) * k_, .7), (su_ + V(.030, .018, -.026) * k_, .62)] if ST == 3 else [])
        for c, m in fi:
            P, F = tubo([su_, (su_ + c) / 2 + V(0, .003, 0) * k_, c], .0017 * k_, 4); R.append((P, F, 'cosa', 7, tinta('#5c7a34'), False)); w = np.arange(5) * 2 * np.pi / 5
            for x in w: d = V(np.cos(x), .55, np.sin(x)); l = V(-np.sin(x), 0, np.cos(x)); P, F = lamina([[c + (d * r + l * z * b + V(0, .16 * r * r / .02, 0)) * m * k_ for z in (-1, 1)] for r, b in ((.002, .0030), (.015, .0102), (.0265, .0046))]); R.append((P, F, 'cosa', 9, tinta('#f2e2dc'), False))
            P, F = sfera(c + V(0, .003, 0) * k_ * m, .0062 * k_ * m, 6, 4); R.append((P, F, 'cosa', 7, tinta('#c98a1c'), False))
    return R
def bb(w, *a): return sum(w[:, SK.ix[x + l]] for x in a for l in (('_s', '_d') if x + '_s' in SK.ix else ('',)))
def placche(p):
    """Per ogni punto della corazza: distanza dal centro della placca, distanza dal solco, fascia dell'orlo (1 sotto le placche)."""
    q = (np.stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1) / k_ - CG) / RG; q = unita(q); D = np.stack([np.linalg.norm(q - d, axis=1) for _, d in PIA] + [np.linalg.norm(q * [-1, 1, 1] - d, axis=1) for _, d in PIA[5:]], 1); D.sort(1); y = p[:, 1] / k_ - CG[1]; orlo = gradino(.028, .022, y); an = np.arctan2(p[:, 0] / RG[0], (p[:, 2] / k_ - CG[2]) / RG[2]); g = np.abs((an / (2 * np.pi) * 24 + .5) % 1 - .5) * 2; so = np.where(orlo > .5, np.minimum((1 - g) * .30, np.abs(y - .025) * 12), np.minimum(D[:, 1] - D[:, 0], np.abs(y - .025) * 12)); return np.where(orlo > .5, .55 * np.abs(y + .01) / .03, D[:, 0]), so, orlo
def verso(p, n, w): return np.tile(V(0, -.3, -1.), (len(p), 1))
def colora(p, n, w, tp, ex, A, ao):
    N1, N2, N3 = RUM.nuvole(p * 16 / k_, 3) - .5, RUM2.nuvole(p * 60 / k_, 2) - .5, RUM.nuvole(p * 34 / k_ + 5, 4) - .5; gu = gradino(.45, .55, bb(w, 'guscio')); d, so, orlo = placche(p); y = p[:, 1] / k_; q = h_(p); x = np.abs(q[:, 0]); te = np.clip(bb(w, 'testa', 'muso', 'mascella', 'palpebra'), 0, 1)
    # giada: nuvole chiare e vene scure sotto una pelle lucida, anelli della crescita
    gi = mescola(np.tile(GI, (len(p), 1)), GI3, np.clip(.10 + 1.6 * N1 + .9 * N3 + .5 * gradino(.34, .05, d), 0, .85)); gi = mescola(gi, GI2, np.clip(gradino(.16, .02, np.abs(N3 + .4 * N1)) * .45 + .45 * gradino(.20, .42, d), 0, .75)); gi = gi * (.86 + .20 * np.sin(d * 95 + 3 * N1))[:, None]; gi = mescola(gi, GI2 * .55, gradino(.075, .012, so)); gi = mescola(gi, GI2 * .8, gradino(-.1, -.5, n[:, 1]) * .6)
    c1, c2, z = celle(p, np.where(te > .5, .0105, .0165)[:, None] * k_); pe = mescola(np.tile(PE, (len(p), 1)), PE3, np.clip(.25 + .9 * (z - .5) + .9 * N1 + .35 * gradino(.0, -.7, n[:, 1]), 0, .85)); pe = mescola(pe, PE2, gradino(.20, .04, c2 - c1) * .85); pe = mescola(pe, PE2, gradino(.6, 1., n[:, 1]) * te * .25)
    pe = mescola(pe, PE3 * 1.15, te * gradino(-.004, -.012, q[:, 1]) * .55); pe = mescola(pe, tinta('#b58a3c'), te * gradino(.0050, .0022, np.abs(q[:, 1] - .002 + .25 * (q[:, 2]))) * gradino(.024, .028, x) * gradino(.006, -.004, q[:, 2]) * .8)      # striscia dorata dietro l'occhio
    be = te * gradino(.026, .033, q[:, 2]); pe = mescola(pe, tinta('#6f6640'), be * .7); bo = te * gradino(.0013, .0005, np.abs(q[:, 1] + .0150 - .07 * (q[:, 2] - .035))) * gradino(-.002, .006, q[:, 2]); pe = mescola(pe, PE2 * .5, bo * .85); na = te * gradino(.0019, .0010, np.hypot(x - .0042, q[:, 1] + .0010)) * (q[:, 2] > .035); pe = mescola(pe, PE2 * .25, na); vo_ = np.linalg.norm(np.stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1) - OC, axis=1) / RO; dr = vicino_rima(p, OC, RO, SG, TG); pe = mescola(pe, PE2 * .35, te * gradino(.17, .05, dr) * (vo_ < 1.4) * 0.9)
    col = mescola(pe * (1 + .24 * N2[:, None]), gi, gu); ruv = np.where(gu > .5, .52 + .3 * gradino(.075, .012, so) + .25 * np.clip(N3 + .3, 0, 1), .62); met = 0 * ruv; quanto = 0 * ruv
    if ST == 3: lu = gu * gradino(.040, .012, so) * (1 - orlo) * gradino(.52, .60, RUM.nuvole(p * 9 / k_ + 2, 2)); col = mescola(col, ACC, lu * .9); met = np.where(lu > .45, .5, met)                       # da grande, la luce filtra da qualche solco
    k = (tp >= 3) & (tp < 13); m_ = materia(p[k], n[k], tp[k], ex[k][:, :3], ao[k], .42 * k_); col[k], ruv[k], met[k] = m_; k = tp == 1
    if k.any(): col[k] = occhio_vero(p[k], OC, SG, tinta('#7a5a1c'), tinta('#2a1c0a'), .58, .12); ruv[k] = .04
    return np.clip(col, 0, 1), np.clip(ruv, .04, 1), met, quanto
def rilievo(p, n, w, tp, ex): gu = gradino(.45, .55, bb(w, 'guscio')); d, so, orlo = placche(p); te = np.clip(bb(w, 'testa', 'muso', 'mascella', 'palpebra'), 0, 1); c1, c2, z = celle(p, np.where(te > .5, .0105, .0165)[:, None] * k_); return ((tp == 0) | (tp == 2)) * (gu * (.0018 * gradino(.0, .09, so) + .00035 * np.sin(d * 95)) + (1 - gu) * .0011 * gradino(.02, .22, c2 - c1)) * k_
PELO = (520. / k_, .020 * k_, .0008 * k_)
def zone(c, n, o):
    b = o[:-2] if o[-2:] in ('_s', '_d') else o
    if b == 'guscio': return 40 if n[1] > .0 else 41
    if b in ('testa', 'muso', 'mascella', 'palpebra'): return 10
    if b in ('braccio', 'avambraccio', 'mano'): return 20 + (c[0] > .104 * k_)
    if b in ('coscia', 'stinco', 'piede'): return 22 + (c[0] > .096 * k_)
    return 0 if n[1] > -.45 else 1
TRIANGOLI = 1500; LENTI = [(H(0, .0, .012), 2.0, .075 * k_ * TE)]; SIGMA = {x: v * k_ for x, v in {'': .014, 'guscio': .0025, 'testa': .012, 'collo': .016, 'muso': .006, 'mascella': .004, 'mano': .006, 'piede': .006, 'avambraccio': .009, 'stinco': .009, 'braccio': .014, 'coscia': .014, 'coda1': .010}.items()}
def chiome(cam, P, T, W, livello):
    """Muschio e fili d'erba attorno al germoglio, qualche ciuffo sull'orlo: più ce n'è, più è grande."""
    gr = (1., 1.5, 2.4)[livello]; m = ((40, 18, 7), (64, 28, 10), (96, 42, 14))[ST - 1][livello]; R = []; p, n, w = semina(cam, P, T, W, lambda a, b: gradino((.036, .046, .062)[ST - 1], .012, np.linalg.norm((a - CI) * [1.2, .4, 1.], axis=1) / k_ + .012 * (RUM.nuvole(a * 60 / k_, 2) - .5)) * (a[:, 1] > .12 * k_), 96 if ST == 3 else 64, 3); p, n, w = p[:m], n[:m], w[:m]; V1, V2, V3 = map(tinta, ('#22401c', '#3f6a26', '#7a9a3e'))
    r = np.random.default_rng(4).uniform(.8, 1.15, (len(p), 1)); R.append(punte(p, n, w, V(0, .75, 0) + n * .55, .0165 * k_, .0050 * k_ * gr, lambda a, k: np.tile((V1, V2, V3)[k], (len(a), 1)) ** 2.2 * r, .6, .05, .85, 5, .3, .42)); return somma(R)
CAR = dict(palpebra=TG['su'] + TG['giu'] + .10, h=.080 * k_, coda=.5, orecchie=0, passo=(.085 * k_, .84), corsa=(.24 * k_, .42), dondola=1.2, schiena=.2, china=.75)
def mosse(D, sk, car):
    """La paura la fa sparire nel guscio; per attaccare si chiude e gira come una trottola; corre a passetti, senza balzi."""
    S, ar, TA, sin, cos, onda = moti.S, moti.arco, moti.TAU, np.sin, np.cos, moti.onda; HH = car['h']
    def dentro(P, a, giu=1.):
        P.t('testa', 0, -.030 * k_ * a, -.045 * k_ * a).t('collo', 0, -.004 * k_ * a, -.045 * k_ * a).r('collo', .25 * a).r('testa', -.20 * a).c('collo', 1 - .25 * a).t('corpo', 0, -.50 * HH * a * giu, 0).c('coda1', 1 - .75 * a)
        if a > .02: P.libere |= {'as', 'ad', 'ps', 'pd'}; P.c('braccio', 1 - .55 * a).c('coscia', 1 - .55 * a).r('braccio', -.5 * a).r('coscia', .5 * a).r('avambraccio', .4 * a).r('stinco', -.4 * a)
    def corre(P, x, s): pa = car['corsa']; moti.passo(P, x, .55, pa[0] * .55, HH * .40, dict(ps=0, pd=.5, **{'as': .52, 'ad': .02})); P.t('corpo', .04 * HH * sin(TA * x), HH * (.12 + .07 * cos(2 * TA * x)), 0).r('corpo', -.06, .05 * sin(TA * x), .10 * sin(TA * x + .6)); P.r('testa', -.10 + .06 * sin(2 * TA * x), 0, -.08 * sin(TA * x)).t('testa', 0, 0, .012 * k_).r('mascella', .12); P.r('coda1', 0, .4 * sin(TA * x)); P.r('cosa', -.18 + .16 * sin(2 * TA * x), 0, .10 * sin(TA * x)); P.occhi(0)
    D['corre'] = (car['corsa'][1], 1, corre)
    def paura(P, x, s): t = .012 * sin(TA * 11 * x); dentro(P, 1.); P.r('corpo', t, 0, t).r('cosa', 3 * t, 0, 2 * t); P.occhi(.35)
    D['paura'] = (1.4, 1, paura)
    def dorme(P, x, s): a = sin(TA * x); dentro(P, .62); P.t('corpo', 0, -.20 * HH + .008 * HH * a, 0).c('corpo', 1 + .006 * a); P.r('collo', .30).r('testa', .15 + .02 * a); P.occhi(1.); P.r('cosa', .05 * a, 0, .05 * sin(TA * x + 1))
    D['dorme'] = (4.4, 1, dorme)
    def fermo2(P, x, s):                                                               # allunga il collo, guarda il suo germoglio e sbadiglia
        a = ar(x, .06, .22, .80, .94); g = ar(x, .20, .32, .46, .56); y = ar(x, .58, .66, .72, .80); P.t('testa', 0, .010 * k_ * a, .014 * k_ * a).r('collo', -.30 * a - .15 * g).r('testa', .15 * a - .35 * g - .30 * y, 1.05 * g, .25 * g).r('mascella', .62 * y); P.occhi(max(y, moti.batte(s, .6, 2.0))); P.r('cosa', .10 * onda(x, 2), 0, .12 * onda(x, 3) * ar(x, .28, .36, .5, .7)); moti.respiro(P, x * 2, .5); P.r('coda1', 0, .3 * onda(x, 3))
    D['fermo2'] = (4.0, 0, fermo2)
    def attacca(P, x, s): c = ar(x, .02, .14, .74, .90); av = ar(x, .16, .46, .54, .88); dentro(P, c, .75); P.r('corpo', 0, TA * 4 * S(.08, .82, x), .06 * onda(x, 8) * c); P.avanza = av * HH * 5.; P.t('corpo', 0, HH * .35 * ar(x, .16, .30, .50, .70), 0); P.occhi(c * .8); P.r('cosa', -.5 * c)
    D['attacca'] = (1.05, 0, attacca)
VISTE = [(tuple(K(*o)), tuple(K(*m)), 60) for o, m in (((.62, .42, .95), (0, .115, .03)), ((1.2, .30, .02), (0, .11, .02)), ((0, .28, 1.20), (0, .12, 0)), ((-.70, .50, -.90), (0, .11, -.02)), ((.34, .28, .56), (0, .145, .14)), ((.1, 1.1, .3), (0, .10, 0)))]
if __name__ == '__main__': crea(M, 'tartaruga')
