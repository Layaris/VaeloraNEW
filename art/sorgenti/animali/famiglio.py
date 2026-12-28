"""Parti comuni dei famigli: dal volume al glb con occhi grandi, palpebre, punte (aculei, ciuffi di pelo o piume, tutte geometria vera) e dodici animazioni.
Uso: python <specie>.py <cartella di lavoro> <stadio 1-3> [argilla | prova | tutto]     poi: node finisci.mjs <cartella di lavoro> famigli <specie>_<stadio>:<triangoli>"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from corpo import *; import moti, vernice as ve

# ------------------------------------------------------------------ pezzi messi a mano. Ognuno: (punti, facce, osso, tipo, tinta (rgb))
# tipi: 1 occhio, 2 palpebra, 3 naso o altro liscio e lucido, 4 stoffa, 5 vimini, 6 metallo dorato, 7 foglia, 8 cuoio o legno, 9 carta, 10 vetro
def sfera(c, r, n=12, m=8, assi=None):
    a = np.arange(n) * 2 * np.pi / n; R = [np.stack([np.sin(b) * np.cos(a), 0 * a + np.cos(b), np.sin(b) * np.sin(a)], 1) for b in np.linspace(.12, np.pi - .12, m)]; q = np.concatenate(R) * np.broadcast_to(r, 3); q = q if assi is None else q @ np.asarray(assi); P = q + c; F = [z for i in range(m - 1) for j in range(n) for x, y in [(i * n + j, i * n + (j + 1) % n)] for z in ((x, y, y + n), (x, y + n, x + n))] + [(0, j + 1, j) for j in range(1, n - 1)] + [((m - 1) * n, (m - 1) * n + j, (m - 1) * n + j + 1) for j in range(1, n - 1)]; return fuori(P, np.array(F), c)
def fuori(P, F, c):
    """Facce girate verso l'esterno rispetto al punto c."""
    P = np.asarray(P, float); F = np.asarray(F); n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); d = (n * (P[F].mean(1) - c)).sum(1) < 0; F = F.copy(); F[d] = F[d][:, ::-1]; return P, F
def lamina(G):
    """Foglio sottile visto da tutte e due le parti: G (righe, colonne, 3)."""
    G = np.asarray(G, float); n, k = G.shape[:2]; F = np.array([z for i in range(n - 1) for j in range(k - 1) for a in [i * k + j] for z in ((a, a + 1, a + k + 1), (a, a + k + 1, a + k))]); P = G.reshape(-1, 3); return np.vstack([P, P]), np.vstack([F, F[:, ::-1] + len(P)])
def tubo(via, r, lati=5):
    via = np.asarray(via, float); t = unita(np.gradient(via, axis=0)); u = unita(np.cross(t, V(.13, 1, .07))); v = np.cross(t, u); r = np.broadcast_to(r, len(via)); a = np.arange(lati) * 2 * np.pi / lati; return anelli([via[i] + r[i] * (np.outer(np.cos(a), u[i]) + np.outer(np.sin(a), v[i])) for i in range(len(via))])
def occhi(c, r, sguardo, osso='testa', fin=.58):
    P, F = palla(c, (r, r, r), sguardo, 10, 5, fin); return [(P, F, osso, 1, (0, 0, 0))]
def assi_occhio(sg): s = unita(np.array(sg, float)); l = unita(np.cross(V(0, 1, 0), s)); return s, l, np.cross(s, l)
def rima(t, T_, verso_):
    """Quanto è alto (in radianti sull'occhio) il margine della palpebra di sopra (+1) o di sotto (-1); t: -1 l'angolo verso il naso, 1 quello di fuori."""
    q = (T_['su'], 2.3, .80) if verso_ > 0 else (T_['giu'], 2.6, .85); picco = np.abs(np.clip(t - .10 * T_.get('punta', 1.), -1, 1)); return T_['incl'] * t + verso_ * q[0] * np.clip(1 - picco ** q[1], 0, 1) ** q[2]
def palpebre(c, r, sg, T_, tinta_, osso='testa'):
    """Le due palpebre vere, con lo spessore del margine: quella di sopra ha il suo osso e scende fino a quella di sotto, che resta ferma. T_: il taglio della specie (su, giu: apertura; incl: quanto l'angolo di fuori è più alto; largo: mezza larghezza), in radianti."""
    s, l, su = assi_occhio(sg); m = 11; t = np.linspace(-1, 1, m); az = t * T_['largo']
    if T_.get('oltre'): t, az, m = np.append(t, 1.), np.append(az, T_['largo'] + T_['oltre']), m + 1      # oltre l'angolo di fuori le palpebre restano chiuse una sull'altra: di lato non spunta la palla dell'occhio
    c = np.asarray(c); d = lambda el, R: c + R * r * (np.cos(az)[:, None] * (np.outer(np.cos(el), s) + np.outer(np.sin(el), su)) + np.outer(np.sin(az), l))      # meridiani attorno alla riga dell'occhio: è il perno su cui la palpebra gira
    a, b = rima(t, T_, 1), rima(t, T_, -1); out = []
    for righe, o in (([d(a - .02, .97), d(a, 1.09)] + [d(a + e, 1.10) for e in (.6, 1.2, 1.8, 2.4)], 'palpebra_s'), ([d(b + .02, .97), d(b, 1.13)] + [d(b - e, 1.12) for e in (.55, 1.10)], osso)):
        P = np.concatenate(righe); F = [z for i in range(len(righe) - 1) for j in range(m - 1) for q in [i * m + j] for z in ((q, q + 1, q + m + 1), (q, q + m + 1, q + m))]; out.append((*fuori(P, F, c), o, 2, tinta_))
    return out
RIMA_ = None
def posa_palpebre(M, cam):
    """Le palpebre si dipingono come se fossero chiuse: colore, verso del pelo, squame e piume della pelle attorno, senza stacco; e la riga scura (le ciglia) cade dove si incontrano. Lo usa quadri()."""
    c, r, T_, sk = M.OC, M.RO, M.TG, M.SK; s, l, su = assi_occhio(M.SG); S = T_['su'] + T_['giu'] + .10; i, te = sk.ix['palpebra_s'], sk.ix['testa']
    def posa(q, n, w, tp, Ta, Bi, ao):
        global RIMA_
        k = tp == 2; n_ = n.copy(); q, n, w, Ta, Bi, ao = (x.copy() for x in (q, n, w, Ta, Bi, ao)); RIMA_ = np.full(len(q), np.nan)
        if not k.any(): return q, n, w, Ta, Bi, ao, n_
        d = unita(q[k] - c); sopra = w[k][:, i] > .5; az, el = np.arcsin(np.clip(d @ l, -1, 1)), np.arctan2(d @ su, d @ s); t = np.clip(az / T_['largo'], -1, 1); a, b = rima(t, T_, 1), rima(t, T_, -1); e2 = el - S * sopra
        RIMA_[k] = np.where(sopra, np.minimum(np.abs(e2 - b) * .55, np.abs(el - a) * 1.3), np.abs(el - b) * .85); v = lambda x, sg_: (x @ l)[:, None] * l + (np.cos(sg_) * (x @ s) - np.sin(sg_) * (x @ su))[:, None] * s + (np.sin(sg_) * (x @ s) + np.cos(sg_) * (x @ su))[:, None] * su; giro = -S * sopra
        q[k] = c + r * (np.cos(az)[:, None] * (np.outer(np.cos(e2), s) + np.outer(np.sin(e2), su)) + np.outer(np.sin(az), l)); Ta[k], Bi[k] = v(Ta[k], giro), v(Bi[k], giro); nn = unita(q[k] - c); g = cam.normale(q[k] + nn * r * .1, .006); n[k] = np.where(np.abs(cam(q[k]))[:, None] < r * 1.2, g, nn); w[k] = 0; w[k, te] = 1; ao[k] = .96; n_[k] = unita(n_[k] + 1.1 * v(n[k], -giro)); return q, n, w, Ta, Bi, ao, n_      # anche la luce si avvicina a quella della pelle attorno
    return posa
def vicino_rima(p, c, r, sg, T_):
    """Distanza (in raggi dell'occhio) dal margine delle palpebre, e quanto si è dentro il contorno dell'occhio."""
    s, l, su = assi_occhio(sg); v = np.stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1) - c; q = unita(v); az, el = np.arcsin(np.clip(q @ l, -1, 1)), np.arctan2(q @ su, q @ s); t = az / T_['largo']; k = np.clip(t, -1, 1); a, b = rima(k, T_, 1), rima(k, T_, -1); f = np.maximum(np.abs(az) - T_['largo'], 0); d = np.hypot(np.minimum(np.abs(el - a), np.abs(el - b)), f); return d if RIMA_ is None or len(RIMA_) != len(d) else np.where(np.isnan(RIMA_), d, RIMA_)
REMI = {}
def penne_vere(R, lista, k, tin=(0, 0, 0), righe=((0, .50), (.35, .95), (.72, 1.), (.93, .74), (1., .24)), piega=.0, spesso=.0009):
    """Penne lunghe una per una (remiganti, ciuffi): foglio a tetto con lo stelo in rilievo e un poco di spessore. lista: (base, direzione, verso di fianco, lungo, mezza larghezza, pesi). Tipo 18."""
    for i, (b, via, lato, L, lar, w) in enumerate(lista):
        v = unita(np.array(via, float)); l = np.array(lato, float); l = unita(l - v * (l @ v)); s = np.cross(v, l); s = s * np.sign(s[0] + 1e-9); G_ = [[(b + v * t * L + l * z * lar * q + s * (-abs(z) * lar * q * .20 + piega * L * t * t)) * k for z in (-1, 0, 1)] for t, q in righe]
        P, F = lamina(G_); P[len(P) // 2:] -= s * spesso * k; REMI[len(R)] = (b * k, v, l, L * k, lar * k); R.append((P, F, np.tile(w, (len(P), 1)), 18, (i / max(len(lista) - 1, 1), *tin[1:]), True))
def nella_penna(p, ex):
    """Per i punti delle penne vere: quanto si è verso la punta (0-1), di quanto fuori dallo stelo (-1..1), e il numero della penna (0-1)."""
    s, x, pz = np.zeros(len(p)), np.zeros(len(p)), ex[:, 6].astype(int); q = np.stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1)
    for i in np.unique(pz): b, v, l, L, lar = REMI[i]; k = pz == i; d = q[k] - b; s[k] = d @ v / L; x[k] = d @ l / lar
    return np.clip(s, 0, 1), np.clip(x, -1, 1), ex[:, 0]
def colore_occhio(p, c, sg, iride, scuro, pupilla=.60):
    """Occhio vivo: iride che si accende in basso, pupilla grande, due riflessi, bordo scuro."""
    v = unita(p - c); a = np.arccos(np.clip(v @ sg, -1, 1)); l = unita(np.cross(V(0, 1, 0), sg)); s = np.cross(sg, l); x, y = v @ l, v @ s; col = mescola(np.tile(np.asarray(scuro) * 1., (len(p), 1)), iride, gradino(.55, -.75, y) * .95); r = np.hypot(x, y); fili = .5 + .5 * np.sin(np.arctan2(y, x) * 26 + 3 * np.sin(np.arctan2(y, x) * 5)); col = col * (1 + .22 * (fili - .5) * gradino(pupilla - .1, pupilla + .2, r))[:, None]
    col = mescola(col, V(.010, .007, .008), gradino(pupilla + .05, pupilla - .05, r)); col = mescola(col, V(.02, .012, .010), gradino(.86, 1.02, a)); lu = lambda dx, dy, r0, r1: gradino(r1, r0, np.arccos(np.clip(v @ unita(sg + l * dx + s * dy), -1, 1))); col = mescola(col, V(1, .99, .96), lu(.30, .40, .20, .29)); return mescola(col, V(.95, .93, .90), lu(-.30, -.36, .06, .13) * .75)
def occhio_vero(p, c, sg, iride, scuro, pupilla=.58, luce=.11):
    """Occhio da animale: iride scura e umida con le fibre appena leggibili, pupilla larga dai bordi morbidi, anello nero e un solo riflesso piccolo. Niente bianco."""
    v = unita(p - c); a = np.arccos(np.clip(v @ sg, -1, 1)); l = unita(np.cross(V(0, 1, 0), sg)); s = np.cross(sg, l); x, y = v @ l, v @ s; r = np.hypot(x, y); an = np.arctan2(y, x); fili = .5 + .5 * np.sin(an * 31 + 3 * np.sin(an * 5)); col = mescola(np.tile(np.asarray(scuro) * 1., (len(p), 1)), iride, gradino(.45, -.65, y) * .85) * (1 + .30 * (fili - .5))[:, None]
    col = mescola(col, V(.012, .009, .009), gradino(pupilla + .10, pupilla - .06, r)); col = mescola(col, V(.014, .010, .009), gradino(.78, .95, a)); d = np.arccos(np.clip(v @ unita(sg + l * .26 + s * .36), -1, 1)); return mescola(col, V(.92, .93, .95), gradino(luce * 1.5, luce, d) * .9)
def posa_occhio(F, da, sg, r, k, quota=.60):
    """Centro dell'occhio: dalla retta che passa per 'da' verso lo sguardo, appoggiato alla pelle e affondato di 'quota' raggi, così ne sporge solo la parte che si vede in un animale vero."""
    e = np.asarray(da) + np.asarray(sg) * np.linspace(.08, -.05, 521)[:, None] * k; D = np.full(len(e), .2)
    for tipo, _, dati, kk, op in F.pezzi: D = unisci(D, F._dist(e, tipo, dati), kk, op)
    return e[np.where(D < 0)[0][0]] - np.asarray(sg) * r * quota
def celle(p, passo, seme=1):
    """Squame e placche: distanza dal centro più vicino e dal secondo, in parti di passo, e un numero a caso per cella. Dove le due distanze si somigliano c'è il solco."""
    q = p / passo; c = np.floor(q); D1, D2, Z = np.full(len(p), 9.), np.full(len(p), 9.), np.zeros(len(p))
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            for l in (-1, 0, 1):
                v = c + [i, j, l]; s = lambda a: np.modf(np.abs(np.sin(v @ [12.9898 + a, 78.233, 37.719 + 3 * a] + seme)) * 43758.5453)[0]; d = np.linalg.norm(q - v - .15 - .7 * np.stack([s(0), s(1.7), s(3.1)], 1), axis=1); m = d < D1; D2 = np.where(m, D1, np.minimum(D2, d)); Z = np.where(m, s(5.3), Z); D1 = np.where(m, d, D1)
    return D1, D2, Z
def materia(p, n, tp, tinte, ao, sc=1.):
    """Colore, ruvidità e metallo dei pezzi che non sono pelle (tipi 3-10), con le stesse materie della bardatura. sc: quanto è fitta la trama (1 = misura del cavallo)."""
    col, ruv, met = np.zeros((len(p), 3)), np.full(len(p), .7), np.zeros(len(p)); a, b = RUM.nuvole(p * 30 / sc, 3), RUM2.nuvole(p * 170 / sc, 2)
    for t in np.unique(tp):
        k = tp == t; q = p[k]; c = tinte[k]; o = ao[k]; u, v = (q[:, 0] + q[:, 2]) , q[:, 1] + .3 * q[:, 2]
        if t == 3: r = (c * (.66 + .50 * a[k] + .18 * b[k])[:, None], 0, .24 + .30 * b[k], 0)
        elif t == 4: x = ve.tessuto(q / sc, u / sc, v / sc, np.array([0, 0, 0.]), .0045, .7); w = ve.tessuto(q / sc, u / sc, v / sc, np.array([1., 1, 1]), .0045, .7)[0]; r = (c * np.minimum(w, 1.3) * 1.15, 0, x[2], 0)
        elif t == 6: r = ve.ottone(q, o, '#a67c38', sc)
        elif t == 7: ve_ = np.abs(np.sin(u * 420 / sc)) ** 6; r = (c * (.62 + .7 * a[k])[:, None] * (1 - .25 * ve_)[:, None], 0, .55, 0)
        elif t == 8: w = ve.cuoio(q / sc, np.array([1., 1, 1]), usura=.0); r = (c * np.minimum(w[0], 1.3) * 1.1, 0, w[2], 0)
        elif t == 9: mc = np.clip(a[k] * 2.4 - 1.1, 0, 1); r = (mescola(c * (.86 + .22 * b[k])[:, None], c * [.66, .52, .36], mc * .6), 0, .9, 0)
        elif t == 10: r = (c * (.45 + 1.1 * gradino(.3, .9, a[k]) * .5 + .35 * o)[:, None], 0, .12, 0)
        else: r = (c * (.6 + .7 * a[k])[:, None], 0, .8, 0)
        col[k], ruv[k], met[k] = r[0], r[2], np.where(np.asarray(r[3]) > .3, np.maximum(r[3], .85), 0)      # 0,5 vuol dire luce: il metallo vero ne sta lontano
    return col, ruv, met

# ------------------------------------------------------------------ punte
def semina(cam, P, T, W, dove, quanti, seme=3):
    """Punti sparsi con ordine sulla pelle, dove 'dove' > 0: [(punto, normale, pesi)], dal più importante. Lato intero (specchiato con un poco di disordine)."""
    g = np.random.default_rng(seme); a = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1); M = max(quanti * 26, 4000); t = g.choice(len(T), M, p=a / a.sum()); r = g.random((M, 2)); r = np.where(r.sum(1, keepdims=True) > 1, 1 - r, r); b = np.stack([1 - r.sum(1), r[:, 0], r[:, 1]], 1)[..., None]; p = (P[T[t]] * b).sum(1); w = (W[T[t]] * b).sum(1); d = dove(p, cam.normale(p, .006)); k = g.random(M) < d; p, w = p[k], w[k]
    dm = np.full(len(p), 9.); i = int(np.argmax(p[:, 1])) if len(p) else 0; sc = []                     # ognuno il più lontano possibile da quelli già messi: ogni parte dell'elenco copre tutto
    for _ in range(min(quanti, len(p))): sc.append(i); dm = np.minimum(dm, np.linalg.norm(p - p[i], axis=1)); i = int(np.argmax(dm))
    return p[sc], cam.normale(p[sc], .008), w[sc]
def punte(p, n, w, verso, lungo, largo, colori, schiaccia=1., curva=.0, morbide=.55, seme=5, affonda=.35, caos=.10, anello=False):
    """Coni sottili a tre facce, dalla pelle verso 'verso'; con anello=True hanno anche il colore di mezzo e la pancia piena. colori(p, k): colore alla base, a metà e in punta. Ritorna un pezzo di maglia già doppio (sinistra e destra)."""
    g = np.random.default_rng(seme); X, NN, C, WW, F = [], [], [], [], []; m = len(p); d = unita(verso + g.normal(0, caos, (m, 3))); l = unita(np.cross(d, n)); u = np.cross(l, d); L = np.broadcast_to(lungo, m) * g.uniform(.84, 1.14, m); R = np.broadcast_to(largo, m); col = [colori(p, k) for k in (0, 1, 2)]; o = 0
    for lato in (1, -1):
        z = V(lato, 1, 1)
        for i in range(m):
            if lato < 0 and p[i, 0] < R[i] * .5: continue
            q0 = p[i] - d[i] * L[i] * affonda * .4; base = [q0 + l[i] * R[i] * np.cos(a) + u[i] * R[i] * schiaccia * np.sin(a) for a in (np.pi / 2, np.pi * 7 / 6, np.pi * 11 / 6)]; pm = p[i] + d[i] * L[i] * .45; med = [pm + (b - q0) * .78 for b in base]; pt = p[i] + d[i] * L[i] + (V(0, -1, 0) * curva - n[i] * curva) * L[i]; Y = np.array(base + (med if anello else []) + [pt]) * z; X.append(Y); c = (q0 + pm) / 2 * z
            nn = unita(np.array([unita(b - q0) for b in base] * (2 if anello else 1) + [n[i]]) * (1 - morbide) + n[i] * morbide) * z; NN.append(nn); C.append(np.concatenate([np.tile(col[0][i], (3, 1))] + ([np.tile(col[1][i], (3, 1))] if anello else []) + [col[2][i][None]])); WW.append(np.tile(w[i] if lato > 0 else w[i][GEM], (len(Y), 1))); f = [(0, 1, 3), (1, 2, 3), (2, 0, 3)] if not anello else [(a, b, b + 3) for a, b in ((0, 1), (1, 2), (2, 0))] + [(a, b + 3, a + 3) for a, b in ((0, 1), (1, 2), (2, 0))] + [(3, 4, 6), (4, 5, 6), (5, 3, 6)]; F.append(fuori(Y, f, Y[:3].mean(0) * .7 + Y[-1] * .3)[1] + o); o += len(Y)
    return dict(P=np.concatenate(X), N=np.concatenate(NN), uv=np.zeros((o, 2)), C=np.clip(np.concatenate(C), 0, 1), W=np.concatenate(WW), F=np.concatenate(F))
GEM = None
def somma(pezzi):
    k = np.cumsum([0] + [len(x['P']) for x in pezzi]); r = {c: np.concatenate([x[c] for x in pezzi]) for c in 'P N uv C W'.split()}; r['F'] = np.concatenate([x['F'] + a for x, a in zip(pezzi, k)]); return r

# ------------------------------------------------------------------ dal volume al file
def crea(M, nome):
    """M: specie già regolata sullo stadio. Deve avere SK, volume(), ASSI, SIGMA, LENTI, pezzi(cam), colora, verso, zone, chiome(cam, P, T, W, livello), CAR, VISTE; facoltativi rilievo, mosse, TRIANGOLI, LATO, PIATTI (tipi di pezzi a facce piane)."""
    global GEM
    lav, che = sys.argv[1], (sys.argv[3:] or ['tutto'])[0]; SK = M.SK; GEM = SK.gemella; F = M.volume(); cam = M.CAM = campo(F, M.ASSI); P0, Q0 = cam.rete; S = V(-1, 1, 1); nome = f'{nome}_{M.ST}'; pz = M.pezzi(cam)
    specchio = lambda q: abs(q[0][:, 0].mean()) > .006 if len(q) < 6 else q[5]         # i pezzi sul lato sinistro hanno il gemello a destra; quelli al centro sono interi
    if che == 'argilla': parti = [(dict(P=P0, F=np.vstack([Q0[:, :3], Q0[:, [0, 2, 3]]])), (.45, .36, .28))]; [parti.extend([(dict(P=q[0], F=q[1]), tuple(map(float, q[4])))] + ([(dict(P=q[0] * S, F=q[1][:, ::-1]), tuple(map(float, q[4])))] if specchio(q) else [])) for q in pz]; guarda(parti, f'{lav}/{nome}_argilla', [M.VISTE[int(i)] for i in os.environ.get('VISTE', '0,1,2,3,4,5').split(',')], lato=(460, 420), campioni=6); sys.exit()
    P, T = meta(P0, Q0, getattr(M, 'TRIANGOLI', 1500), M.LENTI); W = pesa(F, SK, P, T, M.SIGMA); nb = len(P); tipo = np.zeros(len(T), int); parte = tipo.copy(); extra = np.zeros((len(T), 7)); PP, TT, WW, SC = [P], [T], [W], [P.copy()]; h, kh, rh = M.LENTI[0]; d = np.linalg.norm(P - h, axis=1); SC[0] = P + (P - h) * (getattr(M, 'LENTE', .95) * gradino(rh, rh * .5, d))[:, None]; intero_ = [np.zeros(len(T), bool)]; ST_ = getattr(M, 'STIRA', {1: 2.4, 2: 1.2, 3: 1.4})
    for i, q in enumerate(pz):
        p, f, o, tp, ti = q[:5]; w = np.zeros((len(p), len(SK.ossa)))
        if isinstance(o, str): w[:, SK.ix[o]] = 1
        else: w[:] = o
        k = sum(map(len, PP)); PP.append(p); TT.append(f + k); WW.append(w); c = p.mean(0); SC.append(c + (p - c) * ST_.get(tp, 1.) + V(0, 4 + i, 0)); tipo = np.r_[tipo, np.full(len(f), tp)]; parte = np.r_[parte, np.full(len(f), i + 1)]; e = np.zeros((len(f), 7)); e[:, :3] = ti; e[:, 3:6] = c; e[:, 6] = i; extra = np.r_[extra, e]; intero_.append(np.full(len(f), not specchio(q)))
    P, T, W, Sc = map(np.concatenate, (PP, TT, WW, SC)); uno = np.concatenate(intero_); lab = pezze(P, T, W, SK, M.zone, parte); uv = svolgi(Sc, T, lab, .004); lato = 256 if che == 'prova' else getattr(M, 'LATO', 512); tx = quadri(cam, P, T, uv, W, tipo, extra, lato, M.verso, M.colora, getattr(M, 'rilievo', None), M.PELO, None, posa_palpebre(M, cam)); N = normali(P, T); corpo = intero(P, T, N, uv, W, SK)
    n1 = len(corpo['F']) // 2; tieni = np.r_[np.ones(n1, bool), ~uno]; corpo['F'] = corpo['F'][tieni]; piani = np.isin(np.r_[tipo, tipo][tieni], getattr(M, 'PIATTI', ()))
    if piani.any():                                                                    # carta piegata: ogni faccia ha i suoi vertici e la sua luce, le pieghe restano taglienti
        f = corpo['F'][piani].reshape(-1); q = corpo['P'][f].reshape(-1, 3, 3); nn = unita(np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0])).repeat(3, 0); k = len(corpo['P']); corpo = {'P': np.vstack([corpo['P'], corpo['P'][f]]), 'N': np.vstack([corpo['N'], nn]), 'uv': np.vstack([corpo['uv'], corpo['uv'][f]]), 'W': np.vstack([corpo['W'], corpo['W'][f]]), 'F': np.vstack([corpo['F'][~piani], np.arange(len(f)).reshape(-1, 3) + k])}
    usati, inv = np.unique(corpo['F'], return_inverse=True); corpo = {**{c: v[usati] for c, v in corpo.items() if c != 'F'}, 'F': inv.reshape(-1, 3)}
    Pb, Tb, Wb = P[:nb], T[tipo == 0], W[:nb]; g_ = [M.chiome(cam, Pb, Tb, Wb, l) for l in (0, 1, 2)]; ch = somma(g_); liv = [len(x['F']) for x in g_]; print(nome, 'corpo', len(corpo['F']), 'punte', liv); mt = materiale('corpo'); mc = dict(name='punte', pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=getattr(M, 'RUVIDE', .62)))
    if hasattr(M, 'SG'): M.CAR.setdefault('asse', float(np.arctan2(M.SG[0], M.SG[2])))
    mv = moti.cuoci(SK, M.CAR, getattr(M, 'mosse', None)); f = f'{lav}/{nome}.glb'; scrivi_glb(f, nome, SK, [('corpo', corpo, mt), ('punte', ch, mc)], [('corpo_colore', tx[0]), ('corpo_rilievo', tx[1]), ('corpo_orm', tx[2])], None, dict(livelli=dict(punte=liv), velocita={k: round(float(v), 3) for k, v in moti.VELOCITA.items()}, alto=round(float(corpo['P'][:, 1].max()), 3), lungo=round(float(corpo['P'][:, 2].max()), 3))); moti.aggiungi(f, SK, mv); from PIL import Image; Image.fromarray(tx[0]).save(f'{lav}/{nome}_bc.png'); print({k: round(v, 2) for k, v in moti.VELOCITA.items()})
    if che != 'zitto': a = g_[0]; b = 11.; guarda([(corpo, tx)] + spezza(a), f'{lav}/{nome}_vista', [M.VISTE[int(i)] for i in os.environ.get('VISTE', '0,1,2,3,4,5').split(',')], lato=(560, 500), campioni=10)
def spezza(a, gradi=16):
    """Per la foto fuori dal gioco: le punte divise per colore medio (la foto non legge i colori dei vertici)."""
    c = (a['C'][a['F']].mean(1) * gradi).round().astype(int); ch, inv = np.unique(c, axis=0, return_inverse=True); return [(dict(P=a['P'], F=a['F'][inv.ravel() == i]), tuple((ch[i] / gradi).tolist())) for i in range(len(ch))]
