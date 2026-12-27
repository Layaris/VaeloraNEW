"""Kit di costruzione del Borgo: travi, colonne, tetti a tegole vere, pareti.
Si ragiona come nel motore: X a destra, Y in alto, fronte verso +Z, metri. Alla fine si passa a Blender (che ha Z in alto),
si calcola l'ombra di contatto con Cycles e si esporta.
Colore del vertice: R = ombra di contatto, G = tinta (0.5 neutra), B = vento (0..0.45) oppure luce propria (0.5..1), A = strato/255."""
import numpy as np

STRATI = ['legno', 'assi', 'tegola', 'pietra', 'intonaco', 'dettagli', 'stoffe', 'corteccia', 'roccia', 'terra', 'erba', 'lastre', 'colmo', 'sasso']
S = {n: i for i, n in enumerate(STRATI)}
A3 = lambda *p: np.array(p, float)
def unit(v): return v/(np.linalg.norm(v)+1e-12)

class Maglia:
    def __init__(s, seme=1):
        s.P, s.T, s.Q, s.F, s.n = [], [], [], [], 0; s.r = np.random.default_rng(seme); s.pila = [np.eye(4)]; s.tinta0 = .5; s.leggero = False
    # --- trasformazioni annidate
    def spingi(s, x=0, y=0, z=0, giro=0, scala=1.):
        c, k = np.cos(np.radians(giro)), np.sin(np.radians(giro)); sc = np.broadcast_to(np.array(scala, float), 3)
        M = np.array([[c, 0, k, x], [0, 1, 0, y], [-k, 0, c, z], [0, 0, 0, 1.]]); M[:3, :3] = M[:3, :3]*sc; s.pila.append(s.pila[-1]@M)
    def togli(s): s.pila.pop()
    def grezzo(s, P, uv, facce, strato, tinta=None, vento=0.):
        """P (n,3), uv (n,2), facce (m,3 o 4)."""
        P = np.asarray(P, float).reshape(-1, 3); n = len(P); M = s.pila[-1]; P = P@M[:3, :3].T + M[:3, 3]
        q = np.zeros((n, 3)); q[:, 0] = np.clip(s.tinta0 if tinta is None else tinta, 0, 1); q[:, 1] = vento; q[:, 2] = S[strato]
        uv = np.array(uv, float).reshape(-1, 2)
        if strato not in ('dettagli', 'stoffe'): uv = uv-np.floor(uv.min(0))                # si ripete: resta tra 0 e 32
        s.P.append(P); s.T.append(uv); s.Q.append(q); f = np.asarray(facce, int)
        if f.shape[1] == 3: f = np.hstack([f, -np.ones((len(f), 1), int)-s.n])
        s.F.append(f+s.n); s.n += n
    def rete(s, P, uv, strato, tinta=None, vento=0., gira=False):
        """Superficie a griglia (righe, colonne). Normale = d(colonne) x d(righe) se gira=False."""
        P = np.asarray(P, float); m, n = P.shape[:2]; i = np.arange(m*n).reshape(m, n); a, b, c, d = i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]
        f = np.stack([a, b, c, d], -1).reshape(-1, 4); f = f[:, ::-1] if gira else f; s.grezzo(P, uv, f, strato, tinta if np.ndim(tinta) == 0 or tinta is None else np.ravel(tinta), vento if np.ndim(vento) == 0 else np.ravel(vento))
    def var(s, a=.12): return .5+s.r.uniform(-a, a)
    # --- pezzi
    def trave(s, p0, p1, w, h, su=(0, 1, 0), strato='legno', smusso=.12, tinta=None, passo=1.3, testa=True, storta=0., scala_uv=.5):
        """Trave da p0 a p1, larga w e alta h, spigoli smussati, fibra lungo l'asse."""
        p0, p1 = np.array(p0, float), np.array(p1, float); L = np.linalg.norm(p1-p0); d = (p1-p0)/L; su = np.array(su, float)
        if s.leggero:
            if max(w, h) < .13: return
            smusso, testa, passo = 0, False, 4
        if abs(d@unit(su)) > .98: su = A3(0, 0, 1) if abs(d[2]) < .9 else A3(1, 0, 0)
        x = unit(np.cross(su, d)); y = np.cross(d, x); k = smusso*min(w, h)
        a, b = w/2, h/2
        sez = np.array([[a, -b+k], [a, b-k], [a-k, b], [-a+k, b], [-a, b-k], [-a, -b+k], [-a+k, -b], [a-k, -b]]) if k > 0 else np.array([[a, -b], [a, b], [-a, b], [-a, -b]])
        n = max(1, int(np.ceil(L/passo))); t = np.linspace(0, 1, n+1); m = len(sez); sz = np.vstack([sez, sez[:1]])
        per = np.r_[0, np.cumsum(np.linalg.norm(np.diff(sz, axis=0), axis=1))]; o = s.r.random(2)
        P = p0+d*(t[:, None]*L)[..., None]+(sz[:, :1]*x+sz[:, 1:]*y)[None]
        if storta: P = P+(np.sin(t*np.pi)*storta)[:, None, None]*x
        uv = np.stack(np.broadcast_arrays((t[:, None]*L)*scala_uv+o[0], per[None]*scala_uv+o[1]), -1); ti = s.var() if tinta is None else tinta
        if strato == 'assi': uv = uv[..., ::-1]
        s.rete(P, uv, strato, ti)
        if testa:
            for e, fl in ((0, True), (n, False)):
                q = P[e, :-1]; f = [[0, i, i+1] if not fl else [0, i+1, i] for i in range(1, m-1)]
                lo = sez/max(w, h); s.grezzo(q, np.stack([.5+(.5+lo[:, 0]*.86)*.25, .75+(.5+lo[:, 1]*.86)*.25], -1) if strato == 'legno' else lo*.3+o, f, 'dettagli' if strato == 'legno' else strato, ti-.05)
    def tornio(s, prof, lati=12, strato='legno', c=(0, 0, 0), tinta=None, uvs=(1, 1), giro=0, tappo=True, cella=None, vento=0., scala=(1, 1)):
        """Solido di rotazione: prof = [(raggio, y), ...] dal basso in alto. cella=(i,j) usa una casella dell'atlante dettagli."""
        pr = np.array(prof, float); a = np.linspace(0, 2*np.pi, lati+1)+giro; c = np.array(c, float)
        P = np.stack([pr[:, :1]*np.sin(a)*scala[0], np.repeat(pr[:, 1:2], lati+1, 1), pr[:, :1]*np.cos(a)*scala[1]], -1)+c
        lu = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pr, axis=0), axis=1))]; ti = s.var() if tinta is None else tinta
        if cella: uv = np.stack(np.broadcast_arrays((cella[0]+.03+.94*np.abs(((np.arange(lati+1)/lati*uvs[0]) % 2)-1))/4, ((cella[1]+.97-.94*lu/lu[-1]))[:, None]/4), -1); st = 'dettagli'
        elif strato in ('legno',): uv = np.stack(np.broadcast_arrays(lu[:, None]*.5*uvs[1], np.arange(lati+1)/lati*max(1, round(2*np.pi*pr[:, 0].max()*.5*2))*.5*uvs[0]), -1)+s.r.random(2); st = strato
        else: uv = np.stack(np.broadcast_arrays(np.arange(lati+1)/lati*uvs[0], -lu[:, None]*uvs[1]), -1)+(s.r.random(2) if strato not in ('dettagli', 'stoffe') else 0); st = strato
        s.rete(P, uv, st, ti, vento)
        if tappo and pr[-1, 0] > .01:
            s.grezzo(P[-1, :-1], (P[-1, :-1]-c)[:, [0, 2]]*.4+.3 if not cella and strato != 'legno' else np.stack([.5+(.5+.45*np.sin(a[:-1]))*.25, .75+(.5+.45*np.cos(a[:-1]))*.25], -1), [[0, i, i+1] for i in range(1, lati-1)], st if strato != 'legno' else 'dettagli', ti)
    def spazza(s, via, sez, strato, su=(0, 1, 0), scala=None, tinta=None, uvs=(1., 1.), tappi=True, vento=0., chiusa=True, uv0=None):
        """Profilo 2D (x lato, y alto) lungo un percorso 3D."""
        V = np.array(via, float); n = len(V); D = np.gradient(V, axis=0); D /= np.linalg.norm(D, axis=1)[:, None]+1e-12
        sz = np.array(sez, float); sz = np.vstack([sz, sz[:1]]) if chiusa else sz; k = np.ones((n, 2)) if scala is None else np.broadcast_to(np.array(scala, float).reshape(n, -1), (n, 2)); P = []
        su = np.array(su, float); xp = None
        for i in range(n):
            x = np.cross(su, D[i])
            if np.linalg.norm(x) < .15 and xp is not None: x = xp
            x = unit(x); x = -x if xp is not None and x@xp < 0 else x; xp = x; y = np.cross(D[i], x); P.append(V[i]+sz[:, :1]*k[i, 0]*x+sz[:, 1:]*k[i, 1]*y)
        P = np.array(P); per = np.r_[0, np.cumsum(np.linalg.norm(np.diff(sz, axis=0), axis=1))]; lu = np.r_[0, np.cumsum(np.linalg.norm(np.diff(V, axis=0), axis=1))]
        o = s.r.random(2) if uv0 is None else np.array(uv0); uv = np.stack(np.broadcast_arrays(lu[:, None]*uvs[0], per[None]*uvs[1]), -1)+o; ti = s.var() if tinta is None else tinta
        if strato in ('tegola', 'corteccia'): uv = uv[..., ::-1]   # i solchi della corteccia corrono lungo il legno
        s.rete(P, uv, strato, ti, vento)
        if tappi and chiusa:
            m = len(sz)-1
            for e, fl in ((0, True), (n-1, False)): s.grezzo(P[e, :-1], uv[e, :-1], [[0, i, i+1] if not fl else [0, i+1, i] for i in range(1, m-1)], strato, ti)
    def riquadro(s, a, b, c, d, cella=None, strato='dettagli', w=1, h=1, tinta=None, seg=(1, 1), doppio=False, uv=None, vento=0.):
        """Quadrilatero a(basso sin) b(basso des) c(alto des) d(alto sin), visto da davanti. cella = casella dell'atlante."""
        a, b, c, d = (np.array(p, float) for p in (a, b, c, d)); m, n = seg; ti = s.var(.06) if tinta is None else tinta
        t = np.linspace(0, 1, n+1)[None, :, None]; q = np.linspace(0, 1, m+1)[:, None, None]; P = (a*(1-t)+b*t)*(1-q)+(d*(1-t)+c*t)*q
        if cella is not None: uv = (cella[0]/4+.004, cella[1]/4+.004, (cella[0]+w)/4-.004, (cella[1]+h)/4-.004)
        if uv is None:
            lx, ly = np.linalg.norm(b-a), np.linalg.norm(d-a); k = {'assi': .5, 'intonaco': .33, 'pietra': .5, 'lastre': .33}.get(strato, .5); o = s.r.random(2); o[1] = 1. if strato == 'intonaco' else o[1]; uv = (o[0], o[1]+(1-ly*k if ly*k < 1 else 0)*0-ly*k, o[0]+lx*k, o[1])
        U = np.stack(np.broadcast_arrays(uv[0]+(uv[2]-uv[0])*t[..., 0], uv[3]+(uv[1]-uv[3])*q[..., 0]), -1); s.rete(P, U, strato, ti, vento)
        if doppio: s.rete(P, U, strato, ti, vento, gira=True)
    def blocco(s, x0, y0, z0, x1, y1, z1, strato='pietra', seg=1.2, tinta=None, smusso=.03, cella=None, fitto=None):
        """fitto: trama per metro, con lo smusso misurato per intero (niente venature tirate). Volume di muratura con spigolo smussato in alto."""
        strato = 'sasso' if strato == 'pietra' and (min(x1-x0, z1-z0) < 1.35 or y1-y0 < .5) else strato; ti = s.var(.06) if tinta is None else tinta; k = smusso; n = lambda l: max(1, int(np.ceil(abs(l)/seg)))
        kk = {'pietra': .5, 'lastre': .33, 'intonaco': .33, 'assi': .5}.get(strato, .5) if fitto is None else fitto; vs = lambda Y: Y if fitto is None else np.where(Y > y1-k*.5, Y+k*.42, Y)
        X = [(x0, x1, z1, 0), (x1, x0, z0, 2), (z1, z0, x1, 1), (z0, z1, x0, 3)]
        for a, b, c, q in X:
            m, l = n(y1-y0), n(b-a); t = np.linspace(a, b, l+1); y = np.r_[np.linspace(y0, y1-k, m+1), y1]; T, Y = np.meshgrid(t, y); C = np.full(T.shape, c, float); seg_n = {0: 1, 2: -1, 1: 1, 3: -1}[q]; C[-1] -= seg_n*k
            T2 = T.copy(); T2[-1] = np.clip(T[-1], min(a, b)+k, max(a, b)-k); P = np.stack([T2, Y, C], -1) if q in (0, 2) else np.stack([C, Y, T2], -1); s.rete(P, np.stack([(T-a)*np.sign(b-a)*kk+q*.31, -vs(Y)*kk], -1) if cella is None else np.stack([(cella[0]+.03+.94*(T-a)/(b-a))/4, (cella[1]+.97-.94*(Y-y0)/(y1-y0))/4], -1), strato if cella is None else 'dettagli', ti)
        l, m = n(x1-x0), n(z1-z0); T, Z = np.meshgrid(np.linspace(x0+k, x1-k, l+1), np.linspace(z1-k, z0+k, m+1)); s.rete(np.stack([T, np.full(T.shape, y1), Z], -1), np.stack([T*kk, Z*kk], -1) if cella is None else np.stack([(cella[0]+.03+.94*(T-x0)/(x1-x0))/4, (cella[1]+.03+.94*(Z-z0)/(z1-z0))/4], -1), strato if cella is None else 'dettagli', ti)

# ------------------------------------------------------------------ tetti
class Tetto:
    """Tetto a pianta rettangolare: a = mezza lunghezza (X), b = mezza profondità (Z), misurate alla gronda; H = salita fino al colmo;
    g = rientro del padiglione (0 = a capanna, b = padiglione intero, in mezzo = misto con timpano). prof = profondità coperta (per le tettoie di giro)."""
    def __init__(t, a, b, y, H, g=0, prof=None, k=.62, alza=.55, spinta=.35, c=2.6, curva=1.9, sporto=1.2, tim=.62, passo=.20, corso=.30, ricco=True, kc=.72, corna=1., dritto=0):
        t.a, t.b, t.y, t.H, t.g, t.D, t.k, t.U, t.S, t.c, t.cu, t.sp, t.p, t.L, t.ricco, t.tim, t.kc, t.corna, t.dritto = a, b, y, H, g, (prof or b), k, alza, spinta, min(c, b), curva, sporto, passo, corso, ricco, tim, kc, corna, dritto
        t.tot = b                                                            # la curva è pensata sulla profondità intera
    def quota(t, d): q = np.clip(d/t.tot, 0, 1.2); return t.y+t.H*(t.k*q+(1-t.k)*q**t.cu)
    def pt(t, lato, x, d, su=0.):
        """lato 0 = fronte (+Z), 1 = destra (+X), 2 = retro, 3 = sinistra. x lungo la gronda, d verso il colmo."""
        x, d = np.broadcast_arrays(np.asarray(x, float), np.asarray(d, float)); h = t.a if lato % 2 == 0 else t.b; e = np.clip(h-np.abs(x), 0, None)
        if t.dritto and lato % 2 == 0: e = np.where(x*t.dritto*(1 if lato == 0 else -1) > 0, 99, e)
        f = np.clip(1-e/t.c, 0, 1)**2.2*np.clip(1-d/t.c, 0, 1)**(2.2 if t.g > 0 else 1.2); y = t.quota(d)+t.U*f+su; o = t.S*f/1.414
        X = x+np.sign(x)*o; Z = (t.b if lato % 2 == 0 else t.a)-d+o
        if lato == 0: return np.stack([X, y, Z], -1)
        if lato == 2: return np.stack([-X, y, -Z], -1)
        if lato == 1: return np.stack([Z, y, -X], -1)
        return np.stack([-Z, y, X], -1)
    def lim(t, lato, d):
        if lato % 2 == 0: return t.a-np.minimum(d, t.g)
        return t.b-d
    def costruisci(t, m, travetti=True, figure=True, lati=(0, 1, 2, 3), colmo=True, tinta=.5, sott=.14):
        p = t.p; alt = .058*p/.20
        for lato in lati:
            if lato % 2 == 1 and (t.g <= 0 or lato == {1: 1, -1: 3}.get(t.dritto)): continue
            ds = t.dritto*(1 if lato == 0 else -1) if lato % 2 == 0 else 0
            h = t.a if lato % 2 == 0 else t.b; D = t.D if lato % 2 == 0 else min(t.D, t.g); n = int(round(2*h/p)); pp = 2*h/n; nr = max(1, int(round(D/t.L))); dr = D/nr
            ko = np.array([-.29, -.16, .16, .29, .71]) if t.ricco else np.array([-.29, 0, .29, .71]); ox = ko*pp; oy = np.array([.0, alt*.92, alt*.92, .0, .0]) if t.ricco else np.array([0, alt*1.1, 0, 0]); uo = .29+ko
            for i in range(n):
                x = -h+(i+.5)*pp; e = 99 if ds and x*ds > 0 else h-abs(x); dm = D if (lato % 2 == 0 and e >= t.g) else min(D, e)
                if dm < .05: continue
                nn = max(1, int(np.ceil(dm/dr-.05))); P = []; UV = []; ti = tinta+m.r.uniform(-.05, .05)
                for j in range(nn):
                    d0, d1 = j*dr, min((j+1)*dr, dm) if j == nn-1 else (j+1)*dr; sb = m.r.uniform(-.006, .006, 2)
                    for d, lz, v in ((d0, .026, 0), (d1, .0, 1)):
                        d_ = d-(.05 if (j == 0 and v == 0) else 0); P.append(t.pt(lato, x+ox+sb[0], d_, oy+lz*(oy > 0)+sb[1])); UV.append(np.stack([(i+uo)/8, np.full(len(ko), -(j+v*.999)/8)], -1))
                P = np.array(P); UV = np.array(UV)
                if t.ricco: m.rete(P, UV, 'tegola', ti)
                else:                                                         # versione lontana: niente gradini
                    k = np.unique(np.r_[np.arange(0, len(P), 14), len(P)-1]); m.rete(P[k], UV[k], 'tegola', ti)
                if t.ricco:                                                    # dischetto decorato in testa al coppo
                    c = t.pt(lato, x, -.055, alt*.35); an = np.linspace(0, 2*np.pi, 7)[:-1]; r = .29*pp*1.08; ax = [A3(1, 0, 0), A3(0, 0, -1), A3(-1, 0, 0), A3(0, 0, 1)][lato]
                    q = c+np.outer(np.cos(an)*r, ax)+np.outer(np.sin(an)*r, A3(0, 1, 0)); m.grezzo(q, np.stack([(.5+.48*np.cos(an))/4, (2.5-.48*np.sin(an))/4], -1), [[0, k, k+1] for k in range(1, 5)], 'dettagli', tinta)
            # sotto: tavolato, bordo e travetti
            nd = 6 if t.ricco else 3; nx = max(4, int(h*2/(.8 if t.ricco else 2))); d = np.linspace(0, D, nd+1); q = np.linspace(-1, 1, nx+1); X = q[None]*t.lim(lato, d)[:, None]; X = np.where((q[None]*ds > 0) & (ds != 0), q[None]*h, X); DD = np.repeat(d[:, None], nx+1, 1)
            G = t.pt(lato, X, DD, -sott); m.rete(G, np.stack([X*.5, DD*.5], -1), 'assi', .34, gira=True)
            B = np.stack([t.pt(lato, X[0], 0, -sott), t.pt(lato, X[0], 0, .02)]); m.rete(B, np.stack([np.stack([X[0]*.5, 0*X[0]], -1), np.stack([X[0]*.5, 0*X[0]+.08], -1)]), 'legno', .42)
            if travetti and t.ricco:
                pr = min(t.sp+.25, D); nt = int(2*h/.33)
                for i in range(nt+1):
                    x = -h+.12+(2*h-.24)*i/nt; e = 99 if ds and x*ds > 0 else h-abs(x); dl = min(pr, max(e, .35) if t.g > 0 else pr); dd = np.linspace(.06, dl, 3 if t.ricco else 2)
                    V = t.pt(lato, np.full(len(dd), x), dd, -sott-.045); m.spazza(V, [(.037, -.045), (.037, .045), (-.037, .045), (-.037, -.045)], 'legno', tinta=.5, uvs=(.5, .5))
        # creste dei padiglioni (displuvi)
        sez = [(.13, -.10), (.13, .05), (.08, .09), (.075, .24), (.105, .27), (.06, .34), (-.06, .34), (-.105, .27), (-.075, .24), (-.08, .09), (-.13, .05), (-.13, -.10)] if t.ricco else [(.13, -.10), (.09, .32), (-.09, .32), (-.13, -.10)]
        sez = [(x, y*t.kc if y > 0 else y) for x, y in sez]
        if t.g > 0:
            for sx in (1, -1):
                for la in (0, 2):
                    destra = (sx > 0) == (la == 0)
                    if la not in lati or (1 if destra else 3) not in lati or (t.dritto and sx*(1 if la == 0 else -1) == t.dritto): continue
                    dm = min(t.g, t.D); d = np.linspace(dm, 0, 9); V = t.pt(la, sx*(t.a-d), d, .05); out = unit((V[-1]-V[-2])*A3(1, 0, 1)); fine = V[-1]
                    ricc = [fine+out*.20+A3(0, .05, 0), fine+out*.38+A3(0, .16, 0), fine+out*.48+A3(0, .32, 0), fine+out*.45+A3(0, .47, 0), fine+out*.33+A3(0, .53, 0)]
                    V = np.vstack([V, ricc]) if t.U > .1 else V; sc = np.r_[np.ones(9), [.86, .70, .55, .42, .18]] if t.U > .1 else np.ones(9)
                    m.spazza(V, sez, 'colmo', scala=np.stack([sc, sc], 1), tinta=.5, uvs=(.5, 1/1.15), uv0=(0, 0))
                    if figure and t.ricco:
                        for j, q in enumerate((.30, .42, .54)):
                            c = t.pt(la, sx*(t.a-dm*q*.8), dm*q*.8, .05)+A3(0, .33*t.kc, 0); an = np.degrees(np.arctan2(out[0], out[2])); figura(m, c, an, .72-.10*j)
        elif colmo:                                                            # bordo del tetto a capanna
            for sx in (1, -1):
                for la in (0, 2):
                    if la not in lati: continue
                    d = np.linspace(t.D, 0, 10); V = t.pt(la, np.full(10, sx*(t.a-.12)), d, .06); out = unit((V[-1]-V[-2])*A3(1, 0, 1)); fine = V[-1]; V = np.vstack([V, [fine+out*.2+A3(0, .05, 0), fine+out*.38+A3(0, .18, 0), fine+out*.46+A3(0, .36, 0), fine+out*.36+A3(0, .50, 0)]]); sc = np.r_[np.ones(10), [.9, .7, .45, .15]]
                    m.spazza(V, sez, 'colmo', scala=np.stack([sc, sc], 1), tinta=.5, uvs=(.5, 1/1.15), uv0=(0, 0))
        if colmo and t.D >= t.b-.01:
            r = t.a-t.g; n = max(6, int(r*2)); x = np.linspace(-r-.05, r+.05, n+1); y = t.quota(t.D)+.28*np.abs(x/r)**3; V = np.stack([x, y, 0*x], -1)
            if t.dritto: V = np.vstack([V, [[t.a, y.min(), 0]]]) if t.dritto > 0 else np.vstack([[[-t.a, y.min(), 0]], V]); V[:, 1] = np.where(V[:, 0]*t.dritto > 0, t.quota(t.D), V[:, 1])
            m.spazza(V, [(x, y*t.kc if y > 0 else y) for x, y in ((.17, -.12), (.17, .06), (.10, .11), (.10, .36), (.15, .40), (.15, .46), (.07, .53), (-.07, .53), (-.15, .46), (-.15, .40), (-.10, .36), (-.10, .11), (-.17, .06), (-.17, -.12))], 'colmo', tinta=.5, uvs=(.5, 1/1.72), uv0=(0, 0))
            for sx in (1, -1):
              if sx != t.dritto: cresta(m, V[-1 if sx > 0 else 0]+A3(0, .1*t.kc-.1, 0), sx, t.corna, t.ricco or t.corna > 1)
        if t.g < t.b and t.D >= t.b-.01 and t.g >= 0:                          # timpani
            for sx in (1, -1):
                if sx == t.dritto: continue
                xx = sx*(t.a-t.g-(.45 if t.g > 0 else t.tim)); d = np.linspace(max(t.g-.2, 0) if t.g > 0 else t.sp*.55, t.b, 9); zz = t.b-d; y = t.quota(d)-.12; y0 = y[0]
                Y = np.stack([np.full(9, y0), y]); Z = np.stack([zz, zz])
                for sgn in (1, -1):
                    P = np.stack([np.full((2, 9), xx), Y, Z*sgn], -1); m.rete(P, np.stack([Z*sgn*.5, -Y*.5], -1), 'intonaco' if t.g == 0 else 'assi', .42, gira=not (sgn*sx > 0))
                # tavole di bordo, travi e pendaglio intagliato
                xb = sx*(t.a-t.g-.06) if t.g > 0 else sx*(t.a-.03); dd = np.linspace(max(t.g-.1, 0), t.b, 10); al = np.clip(1-dd/t.c, 0, 1)**1.2 if t.g == 0 else 0*dd
                for sg in (1, -1):
                    V = np.stack([np.full(10, xb)+sx*al*t.S/1.414, t.quota(dd)-.20+t.U*al, sg*(t.b-dd+t.S/1.414*al)], -1); m.spazza(V, [(.035, -.17), (.035, .15), (-.035, .15), (-.035, -.17)], 'legno', tinta=.44, uvs=(.5, .5))
                yt = t.quota(t.b)
                m.riquadro(*[A3(xb+sx*.05, yy, z*sx) for yy, z in ((yt-1.05, .32), (yt-1.05, -.32), (yt-.30, -.32), (yt-.30, .32))], cella=(1, 1), tinta=.55, doppio=True)
                hz = t.b-d[0]-.1; m.trave((xx+sx*.08, y0+.12, -hz), (xx+sx*.08, y0+.12, hz), .16, .24, tinta=.45); m.trave((xx+sx*.08, y0+.2, 0), (xx+sx*.08, yt-.3, 0), .2, .16, tinta=.45)
                q = .5; ym = t.quota(d[0]+(t.b-d[0])*q)-.25; hm = (t.b-d[0])*(1-q); m.trave((xx+sx*.08, ym, -hm), (xx+sx*.08, ym, hm), .13, .18, tinta=.45)
                for sg in (1, -1): m.trave((xx+sx*.06, y0+.2, sg*hz*.5), (xx+sx*.06, ym+.02, sg*hz*.5), .13, .13, tinta=.45)

def figura(m, c, giro, k=1.):
    """Piccola belva seduta sulla cresta (nostra: leone con criniera a raggi)."""
    m.spingi(*c, giro=giro, scala=k)
    m.tornio([(.085, 0), (.095, .06), (.07, .17), (.05, .24)], 6, 'colmo', tinta=.42, uvs=(.5, .5), scala=(1, 1.25)); m.tornio([(.02, .20), (.085, .25), (.09, .31), (.045, .38), (.0, .40)], 7, 'colmo', c=(0, 0, .05), tinta=.42, uvs=(.5, .5), tappo=False)
    m.spazza([(0, .04, -.10), (0, .16, -.17), (0, .30, -.13), (0, .36, -.19)], [(.025, -.02), (0, .03), (-.025, -.02)], 'colmo', su=(1, 0, 0), scala=[1.2, 1.1, .8, .2], tinta=.42); m.togli()

def cresta(m, c, sx, k=1., ricco=True):
    """Terminale del colmo: un'onda che si arriccia verso l'interno, con punte come raggi."""
    m.spingi(*c, giro=0 if sx > 0 else 180, scala=(k*.78, k*.66, k*.9))
    t = np.linspace(0, 1, 12 if ricco else 6); via = np.array([(-.35, .30), (-.05, .32), (.20, .42), (.34, .62), (.36, .86), (.24, 1.06), (.04, 1.12), (-.10, 1.02), (-.10, .90), (-.02, .85)]); u = np.linspace(0, 1, len(via)); q = np.stack([np.interp(t, u, via[:, 0]), np.interp(t, u, via[:, 1]), 0*t], -1)
    m.spazza(q, [(.13, -.17), (.13, .12), (.05, .19), (-.05, .19), (-.13, .12), (-.13, -.17)], 'colmo', su=(0, 0, 1), scala=np.stack([1.45-1.05*t, 1.75-1.35*t], 1), tinta=.46, uvs=(.5, .7))
    if ricco:
        for x, y, a, l in ((.40, .46, .05, .42), (.52, .66, .35, .42), (.52, .88, .75, .40), (.38, 1.10, 1.15, .38), (.14, 1.22, 1.65, .32), (-.08, 1.16, 2.3, .22)):
            d = A3(np.cos(a), np.sin(a), 0); p = A3(x-.08, y, 0); m.spazza([p, p+d*l*.6+A3(0, .03, 0), p+d*l+A3(-.02, .10, 0)], [(.06, -.05), (0, .06), (-.06, -.05)], 'colmo', su=(0, 0, 1), scala=[1, .7, .1], tinta=.46)
    m.togli()

# ------------------------------------------------------------------ pezzi di struttura
def colonna(m, x, z, y0, y1, r=.17, base=True, lati=12, tinta=.5, plinto=.30):
    if m.leggero: lati = 6
    if base: m.tornio([(r*1.75, y0), (r*1.8, y0+.10), (r*1.55, y0+.16), (r*1.62, y0+.22), (r*1.15, y0+plinto)], lati, 'sasso', (x, 0, z), .5, (2, .5), tappo=False); y0 += plinto-.02
    h = y1-y0; m.tornio([(r, y0), (r*1.03, y0+h*.33), (r*.97, y0+h*.7), (r*.90, y1)], lati, 'legno', (x, 0, z), tinta, (1, 1), tappo=False)

def mensola(m, x, y, z, giro=0, ordini=2, k=1.):
    """Gruppo di mensole a incastro sotto la gronda, sporge verso +Z locale."""
    if m.leggero: return
    m.spingi(x, y, z, giro, k)
    m.trave((0, .0, 0), (0, .14, 0), .30, .30, tinta=.46, testa=True)
    for i in range(ordini):
        yy = .20+i*.24; l = .38+.26*i; m.trave((-l, yy, .20*i), (l, yy, .20*i), .11, .15, tinta=.48); m.trave((0, yy, -.25), (0, yy+.02, .35+.24*i), .12, .15, tinta=.46)
        for s in (-1, 1): m.trave((s*(l-.09), yy+.075, .20*i), (s*(l-.09), yy+.17, .20*i), .16, .16, tinta=.5, smusso=.2)
        m.trave((0, yy+.075, .28+.24*i), (0, yy+.17, .28+.24*i), .16, .16, tinta=.5, smusso=.2)
    m.togli()

def campata(m, p0, p1, h, tipo, y=0.):
    """Riempie lo spazio tra due colonne. Visto da fuori p0 è a sinistra e p1 a destra."""
    p0, p1 = np.array(p0, float), np.array(p1, float); L = np.linalg.norm(p1-p0); d = (p1-p0)/L; f = np.cross(d, A3(0, 1, 0)); P = lambda t, yy, o=0.: p0+d*t+A3(0, y+yy, 0)+f*o
    def q(t0, y0, t1, y1, o=0., **k): m.riquadro(P(t0, y0, o), P(t1, y0, o), P(t1, y1, o), P(t0, y1, o), **k)
    if tipo == 'aperto': return
    def telaio(ys, spess=.13):
        for yy in ys: m.trave(P(0, yy, .02), P(L, yy, .02), spess, .13, tinta=.45, testa=False)
    ns = max(1, int(round(L/.9)))
    if tipo in ('finestra', 'finestra2', 'rombi'):
        b = h*.30; t = h*.84; telaio((.07, b, t, h-.06)); n = max(1, int(round(L/((t-b)*.66))))
        e = 0
        for i in range(n): q(L*i/n+.03*e, .1*e, L*(i+1)/n-.03*e, b, -.03, cella=(1, 1) if tipo == 'finestra2' and not m.leggero else (3, 1), tinta=.74, seg=(1, 2))
        cel = {'finestra': (0, 0), 'finestra2': (2, 0), 'rombi': (3, 0)}[tipo]
        for i in range(n):
            q(L*i/n+.05*e, b+.05*e, L*(i+1)/n-.05*e, t-.05*e, -.03, cella=cel, tinta=.56, seg=(2, 2))
            if i: m.trave(P(L*i/n, b, .03), P(L*i/n, t, .03), .10, .10, tinta=.45, testa=False)
        q(0, t, L, h, -.03, strato='intonaco', tinta=.45, seg=(1, ns))
        for i in range(1, 2*n): m.trave(P(L*i/n/2, t, .0), P(L*i/n/2, h, .0), .07, .07, tinta=.45, testa=False, smusso=0)
    elif tipo == 'porta':
        t = h*.82; telaio((t, h-.06)); q(.08, 0, L-.08, t, -.05, cella=(0, 1), seg=(3, 3), tinta=.45); q(0, t, L, h, -.03, cella=(2, 1), tinta=.5)
        for a in (.06, L-.06): m.trave(P(a, 0, .02), P(a, t, .02), .14, .12, tinta=.42, testa=False)
    elif tipo == 'assi':
        q(0, 0, L, h, -.02, strato='assi', seg=(3, max(2, ns)), tinta=.46); telaio((.07, h*.5, h-.06))
    elif tipo == 'intonaco':
        q(0, 0, L, h*.38, -.02, strato='assi', seg=(1, max(2, ns)), tinta=.44); q(0, h*.38, L, h, -.03, strato='intonaco', seg=(2, max(2, ns)), tinta=.45); telaio((.07, h*.38, h-.06))
        for i in range(1, ns): m.trave(P(L*i/ns, h*.38, .0), P(L*i/ns, h, .0), .10, .09, tinta=.45, testa=False)
    elif tipo == 'pietra': q(0, 0, L, h, 0, strato='pietra', seg=(3, max(2, ns)))

def ringhiera(m, p0, p1, y, h=.8, grata=True):
    p0, p1 = np.array(p0, float), np.array(p1, float); L = np.linalg.norm(p1-p0); d = (p1-p0)/L; n = max(1, int(round(L/1.5))); u = A3(0, 1, 0)
    for i in range(n+1):
        c = p0+d*L*i/n+u*y; m.trave(c, c+u*(h+.10), .10, .10, tinta=.45)
    for yy, s in ((h, .10), (h*.66, .06), (.12, .08)): m.trave(p0+u*(y+yy), p1+u*(y+yy), s, s, tinta=.48, testa=False)
    if grata and not m.leggero:
        k = int(L/.22)
        for i in range(1, k): c = p0+d*L*i/k+u*y; m.trave(c+u*.12, c+u*h*.66, .04, .04, tinta=.44, testa=False, smusso=0)

# ------------------------------------------------------------------ verso Blender
def in_blender(m, nome, ao_dist=1.8, campioni=48, suolo=True, minimo=.26, piega=38, ao=True, salda=False):
    """salda: i punti che stanno nello stesso posto diventano uno, così la luce non si spezza dove la trama ricomincia."""
    import bpy
    P = np.vstack(m.P); T = np.vstack(m.T); Q = np.vstack(m.Q); F = np.vstack(m.F)
    if salda:                                                                           # un quadrato con due angoli nello stesso punto (i poli dei sassi) è un triangolo
        _, uno, dove = np.unique(np.round(P, 5), axis=0, return_index=True, return_inverse=True); dove = np.ravel(dove)
        for k in np.where(F[:, 3] >= 0)[0]:
            g = dove[F[k]]; u = [i for i in range(4) if g[i] != g[(i+1) % 4]]
            if len(u) == 3: F[k] = [*F[k][u], -1]
        g = np.where(F >= 0, dove[F], -1-np.arange(4)); F = F[[len(set(q)) == 4 for q in g]]
    tri = F[:, 3] < 0
    Pb = np.stack([P[:, 0], -P[:, 2], P[:, 1]], -1); me = bpy.data.meshes.new(nome); lt = np.where(tri, 3, 4); piatte = F.ravel()[(np.arange(4)[None] < lt[:, None]).ravel()]; orig = piatte
    if salda: piatte = dove[piatte]; Pb, Q = Pb[uno], Q[uno]
    me.vertices.add(len(Pb)); me.vertices.foreach_set('co', Pb.astype('f4').ravel()); me.loops.add(len(piatte)); me.loops.foreach_set('vertex_index', piatte.astype('i4')); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.r_[0, np.cumsum(lt)[:-1]].astype('i4'))
    uv = me.uv_layers.new(name='UVMap'); t = T[orig].copy(); t[:, 1] = 1-t[:, 1]; uv.data.foreach_set('uv', t.astype('f4').ravel()); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); me.set_sharp_from_angle(angle=np.radians(piega)); te = Q[:, 2] == S['tegola']
    if te.any() and 'sharp_edge' in me.attributes:                                      # i coppi restano tondi: meno vertici e luce piu morbida
        ev = np.empty(len(me.edges)*2, 'i4'); me.edges.foreach_get('vertices', ev); ev = ev.reshape(-1, 2); sh = np.empty(len(ev), bool); me.attributes['sharp_edge'].data.foreach_get('value', sh); sh[te[ev[:, 0]] & te[ev[:, 1]]] = False; me.attributes['sharp_edge'].data.foreach_set('value', sh)
    ob = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(ob); occ = np.ones(len(Pb))
    if ao: occ = occlusione(ob, ao_dist, campioni, suolo)
    c = me.color_attributes.new('_dati', 'FLOAT_COLOR', 'POINT'); buf = np.stack([np.clip(minimo+(1-minimo)*occ, 0, 1), Q[:, 0], Q[:, 1], Q[:, 2]/255], -1); c.data.foreach_set('color', buf.astype('f4').ravel()); me.color_attributes.active_color = c
    print(nome, 'triangoli', int(tri.sum()+2*(~tri).sum()), 'vertici', len(Pb), flush=True); return ob

def occlusione(ob, dist, campioni, suolo=True):
    import bpy
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = campioni; sc.cycles.device = 'CPU'; sc.render.threads_mode = 'FIXED'; sc.render.threads = 2
    if not sc.world: sc.world = bpy.data.worlds.new('m')
    sc.world.light_settings.distance = dist; me = ob.data; altri = [o for o in sc.objects if o is not ob]
    for o in altri: o.hide_render = True
    g = None
    if suolo: gm = bpy.data.meshes.new('suolo'); gm.from_pydata([(-60, -60, 0), (60, -60, 0), (60, 60, 0), (-60, 60, 0)], [], [(0, 1, 2, 3)]); g = bpy.data.objects.new('suolo', gm); sc.collection.objects.link(g)
    a = me.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = a
    if not me.materials: me.materials.append(bpy.data.materials.new('m'))
    for o in sc.objects: o.select_set(False)
    ob.select_set(True); bpy.context.view_layer.objects.active = ob; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS'); v = np.empty(len(me.vertices)*4, 'f4'); me.color_attributes['ao'].data.foreach_get('color', v); me.color_attributes.remove(me.color_attributes['ao'])
    if g: bpy.data.objects.remove(g)
    for o in altri: o.hide_render = False
    return v.reshape(-1, 4)[:, 0]

def esporta(oggetti, file):
    import bpy
    for o in bpy.context.scene.objects: o.select_set(o in oggetti)
    for o in oggetti: o.data.materials.clear()
    bpy.ops.export_scene.gltf(filepath=file, export_format='GLB', use_selection=True, export_yup=True, export_vertex_color='NONE', export_attributes=True, export_materials='NONE', export_animations=False)

def pulisci():
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True)
