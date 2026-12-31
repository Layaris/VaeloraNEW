"""Alberi, cespugli, rocce e pinnacoli della Valle di Lumeria. Uso: python ricetta_natura.py <uscita.glb> [nomi...]
Alberi: scheletro cresciuto verso le nuvole di foglie (colonizzazione dello spazio), rami a tubo, schede di foglie con normali morbide."""
import sys, os; sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'comune'))
from kit import *
from rumori import fbm, perlin, liscio
from scipy.spatial import cKDTree

def cresci(nuvole, tronco, r, punti=1400, passo=.38, influenza=4.5, ucci=.75):
    """nuvole = [(x,y,z,rx,ry,rz)], tronco = polilinea iniziale. Restituisce punti e padri."""
    A = []
    vol = np.array([n[3]*n[4]*n[5] for n in nuvole])**.8; vol /= vol.sum()
    for n, v in zip(nuvole, vol):
        k = int(punti*v)+8; q = r.normal(size=(k, 3)); q /= np.linalg.norm(q, axis=1)[:, None]; q *= r.uniform(.25, 1, (k, 1))**.45; A.append(q*np.array(n[3:])+np.array(n[:3]))
    A = np.vstack(A); P = [np.array(tronco[0], float)]; G = [-1]
    for a, b in zip(tronco[:-1], tronco[1:]):
        a, b = np.array(a, float), np.array(b, float); n = max(1, int(np.linalg.norm(b-a)/passo))
        for i in range(1, n+1): P.append(a+(b-a)*i/n); G.append(len(P)-2)
    for giro in range(130):
        T = cKDTree(np.array(P)); d, i = T.query(A); inf = influenza if giro > 12 else 30; ok = d < inf
        if not ok.any(): break
        dirz = {}
        for a, j in zip(A[ok], i[ok]): v = a-P[j]; dirz.setdefault(j, []).append(v/(np.linalg.norm(v)+1e-9))
        nuovi = 0; base = np.array(P)
        for j, v in dirz.items():
            q = unit(np.mean(v, 0)+r.normal(0, .16, 3)+(unit(P[j]-P[G[j]])*.35 if G[j] >= 0 else 0)); n = P[j]+q*passo
            if np.linalg.norm(base-n, axis=1).min() < passo*.45: continue
            P.append(n); G.append(j); nuovi += 1
        A = A[cKDTree(np.array(P)).query(A)[0] > ucci]
        if not nuovi or not len(A): break
    return np.array(P), np.array(G)

def tubi(m, P, G, r0, fine, esp=2.35, taglio=.035, lati=(12, 8, 6, 4), radici=True, lobi=.75, punte=None, oltre=0, raggi=None, salto=2):
    """`oltre`: nodi in più dopo il taglio, sempre più sottili: il ramo finisce ad ago tra le foglie. `punte`: ci scrive dove finisce ogni ramo e verso dove guarda."""
    n = len(P); R = np.zeros(n); figli = [[] for _ in range(n)]
    for i in range(1, n): figli[G[i]].append(i)
    for i in range(n-1, -1, -1): R[i] = (sum(R[c]**esp for c in figli[i]))**(1/esp) if figli[i] else fine
    R *= r0/R[0]*1.; R = np.maximum(R, fine*.8)
    if raggi is not None: R = np.asarray(raggi, float)                                                        # raggi già decisi da chi ha disegnato lo scheletro
    pila = [(0, None)]
    while pila:
        i, padre = pila.pop(); cat = [padre, i] if padre is not None else [i]
        while figli[i]:
            c = sorted(figli[i], key=lambda k: -R[k]); pila += [(k, i) for k in c[1:]]; i = c[0]; cat.append(i)
        rr = R[cat].copy()
        if padre is not None: largo0, rr[0] = min(rr[0]*.92, rr[1]*1.9), min(rr[0], rr[1]*1.35)
        if rr.max() < taglio: continue
        k0 = int((rr >= taglio).sum()); k = min(len(cat), max(2, k0)+oltre); V = P[cat[:k]].copy(); rr = rr[:k].copy(); V[0] += (P[G[padre]]-P[padre])*.75 if padre is not None and G[padre] >= 0 else 0; 
        if oltre: n_ = min(k-1, oltre+2); rr[-n_:] = np.minimum(rr[-n_:], rr[-n_-1]*np.linspace(1, 0, n_+1)[1:]**.85+.003)   # la punta va a morire: niente rami mozzati
        else: rr[-1] *= .25
        if punte is not None: punte.append((V[-1].copy(), unit(V[-1]-V[-2])))
        if k > 3 and rr.max() < .25: s = np.unique(np.r_[np.arange(0, k, salto), k-1]); V, rr = V[s], rr[s]; k = len(V)
        l = lati[0] if rr.max() > .35 else lati[1] if rr.max() > .15 else lati[2] if rr.max() > .07 else lati[3]
        a = np.linspace(0, 2*np.pi, l+1)[:-1]; giri = max(1, round(rr.max()*5))
        if padre is not None: rr[0] = largo0 if k > 2 else min(rr[0], R[padre]*.45)                                                    # il ramo si allarga dove nasce: niente innesti ad angolo
        D = np.gradient(V, axis=0); D /= np.linalg.norm(D, axis=1)[:, None]+1e-9; x = unit(np.cross(D[0], A3(.3, .2, 1) if abs(D[0][2]) < .9 else A3(1, 0, 0))); Pp = []; lu = np.r_[0, np.cumsum(np.linalg.norm(np.diff(V, axis=0), axis=1))]
        aa = np.r_[a, 2*np.pi]
        for j in range(k):
            x = unit(x-D[j]*(x@D[j])); y = np.cross(D[j], x); q = rr[j]*np.ones(l+1)
            if radici and padre is None: q = q*(1+lobi*np.exp(-lu[j]/.55)*(.55+.45*np.cos(aa*5+.6))+.13*np.sin(aa*3+lu[j]*.7)*np.exp(-lu[j]/7)+.06*np.sin(aa*7+lu[j]))
            Pp.append(V[j]+np.outer(np.cos(aa)*q, x)+np.outer(np.sin(aa)*q, y))
        w = np.clip(.10-rr, 0, .10)*1.2; m.rete(np.array(Pp), np.stack(np.broadcast_arrays(aa/(2*np.pi)*giri, -lu[:, None]*.52), -1), 'corteccia', .5, np.repeat(w[:, None], l+1, 1))
    return R

def carte(P, dirz, dim, r, nuv, celle=(0, 1), tinta=0., piatte=0., scuro=None):
    """Schede quadrate: posizione, direzione verso fuori. Le normali seguono una sfera attorno alla nuvola più vicina."""
    n = len(P); v = np.zeros((n, 4, 3)); uv = np.zeros((n, 4, 2)); nn = np.zeros((n, 4, 3)); C = np.array([q[:3] for q in nuv]); RR = np.array([q[3:] for q in nuv]); tutto = C.mean(0)
    for i in range(n):
        d = unit(dirz[i]+r.normal(0, .55, 3)); 
        if piatte: d = unit(d*(1-piatte)+A3(0, 1, 0)*piatte)
        a = unit(np.cross(d, r.normal(size=3))); b = np.cross(d, a); s = (dim[i] if np.ndim(dim) else dim)*r.uniform(.72, 1.28)/2
        q = np.array([P[i]-a*s-b*s, P[i]+a*s-b*s, P[i]+a*s+b*s, P[i]-a*s+b*s]); v[i] = q
        k = np.argmin((((P[i]-C)/RR)**2).sum(1)); nv = (q-C[k])/RR[k]; nv = nv/np.maximum(np.linalg.norm(nv, axis=1)[:, None], .3)*.62+unit(P[i]-tutto)*.28+A3(0, .22, 0); nn[i] = nv/np.linalg.norm(nv, axis=1)[:, None]
        c = celle[r.integers(len(celle))]; x, y = c % 2, c//2; uv[i] = np.array([[x, y+1], [x+1, y+1], [x+1, y], [x, y]])*.5+np.array([[.004, -.004], [-.004, -.004], [-.004, .004], [.004, .004]])
    return v, uv, nn

def foglie_blender(nome, v, uv, nn, occ, tinta, vento, oliva=0.):                # occ, tinta e vento: un numero per scheda, oppure uno per vertice
    """Mesh di sole schede con normali scritte da noi."""
    import bpy
    n = len(v); P = v.reshape(-1, 3); Pb = np.stack([P[:, 0], -P[:, 2], P[:, 1]], -1); N = nn.reshape(-1, 3); Nb = np.stack([N[:, 0], -N[:, 2], N[:, 1]], -1)
    me = bpy.data.meshes.new(nome); me.from_pydata(Pb.tolist(), [], np.arange(n*4).reshape(-1, 4).tolist()); u = me.uv_layers.new(name='UVMap'); t = uv.reshape(-1, 2).copy(); t[:, 1] = 1-t[:, 1]; u.data.foreach_set('uv', t.astype('f4').ravel())
    me.polygons.foreach_set('use_smooth', np.ones(n, bool)); me.normals_split_custom_set_from_vertices(Nb.tolist())
    c = me.color_attributes.new('_dati', 'FLOAT_COLOR', 'POINT'); r4 = lambda x: np.asarray(x, float).ravel() if np.ndim(x) == 2 else np.repeat(np.asarray(x, float), 4); c.data.foreach_set('color', np.stack([r4(occ), r4(tinta), r4(vento), np.full(n*4, oliva)], -1).astype('f4').ravel())
    ob = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(ob); print(nome, 'schede', n, flush=True); return ob

def radici_vere(m, base, r0, quante, seme, liv, lobi=False):
    """Radici che escono dal ceppo, si piegano e spariscono sotto terra."""
    r = np.random.default_rng(seme+40); lt = (7, 5, 4, 3)[liv]; c = np.linspace(0, 2*np.pi, lt+1)[:-1]
    for i in range(quante):
        a = (i+r.uniform(-.28, .28))/quante*2*np.pi; l = r0*r.uniform(1.5, 2.7)+.2; u = A3(np.cos(a), 0, np.sin(a))
        if lobi: g = (2*np.pi*(i % 5)-.6)/5+(.42 if i > 4 else 0); u = A3(np.cos(g)*.958-np.sin(g)*.287, 0, -np.cos(g)*.287-np.sin(g)*.958)   # sui lobi del colletto: la radice continua il tronco
        n = A3(-u[2], 0, u[0])*r.uniform(-.35, .35)*l; w = r0*r.uniform(.30, .46); b = A3(base[0], 0, base[2])
        w *= .72 if lobi else 1
        # nascono sottili dentro il tronco (niente anello alla giunzione), si gonfiano al colletto e sono già magre quando entrano in terra: mai un moncone. Partono basse: più in alto sembrano zampe appoggiate al tronco
        via = [b+u*r0*.45+A3(0, r0*1.15, 0), b+u*r0*1.10+A3(0, r0*.40, 0), b+u*(r0*1.45+l*.15)+n*.15+A3(0, w*.16, 0), b+u*(r0*1.3+l*.50)+n*.6+A3(0, -w*.18, 0), b+u*(r0*1.3+l*.92)+n*1.1+A3(0, -.06-.12*l, 0), b+u*(r0*1.3+l*1.3)+n*1.4+A3(0, -.45-.75*l, 0)]
        k = [.35, .95, .95, .72, .42, .14]
        if liv: via, k = [via[0], via[1], via[3], via[5]], [.22, .85, .70, .14]
        m.spazza(via, np.stack([w*np.cos(c), w*1.15*np.sin(c)], -1), 'corteccia', scala=k, tinta=.5, uvs=(.52, .5), tappi=False)

def apri(N, seme, k=4):
    r = np.random.default_rng(seme); M = []
    for x, y, z, a, b, c in N:
        for _ in range(k): d = r.normal(size=3); d /= np.linalg.norm(d); q = r.uniform(.44, .64); M.append((x+d[0]*a*.80, y+d[1]*b*.86, z+d[2]*c*.80, a*q, b*q, c*q))
    return M

def schede(P, D, L, W, r, nuv, celle, centro, tutto):
    """Schede appese a un punto del ramo: `centro` 0 = attaccate per il gambo (in basso), .5 = infilate al centro."""
    n = len(P); C = np.array([q[:3] for q in nuv]); RR = np.array([q[3:] for q in nuv]); b = D/np.linalg.norm(D, axis=1)[:, None]; a = np.cross(b, r.normal(size=(n, 3))); a /= np.linalg.norm(a, axis=1)[:, None]; b0 = P-b*(L*(.03 if centro == 0 else centro))[:, None]; b1 = b0+b*L[:, None]; w = a*(W/2)[:, None]
    v = np.stack([b0-w, b0+w, b1+w, b1-w], 1); x, y = celle % 2, celle//2; q = np.array([[.004, .996], [.996, .996], [.996, .004], [.004, .004]]); uv = (np.stack([x, y], -1)[:, None]+q[None])*.5
    m = v.mean(1); k = np.array([np.argmin((((p-C)/RR)**2).sum(1)) for p in m]); nv = (v-C[k][:, None])/RR[k][:, None]; nv /= np.maximum(np.linalg.norm(nv, axis=2, keepdims=True), .3); e = m-tutto; e /= np.linalg.norm(e, axis=1)[:, None]+1e-9
    nn = nv*.62+e[:, None]*.28+A3(0, .22, 0); nn /= np.linalg.norm(nn, axis=2, keepdims=True); d = (m-C[k])/RR[k]; return v, uv, nn, np.linalg.norm(d, axis=1), d[:, 1]

def albero(nome, nuvole, tronco, seme, r0, dim, quante, punti=1400, passo=.38, fine=.016, l1=.27, taglio=.035, tinta=.5, interno=.42, scarto=.22, ucci=.75, sopra=.8, cade=.14, lontani=(90, 30), tagli=(1, 1.7, 2.6, 6.)):
    """Ogni ciuffo nasce da un ramo disegnato: mai foglie nel vuoto, a nessuna distanza."""
    r = np.random.default_rng(seme); P, G = cresci(nuvole, tronco, r, punti, passo, ucci=ucci); fatti = []; gig = nome == 'albero_gigante'
    for liv, (q, k) in enumerate(((quante, 1.), (int(quante*l1), 1.62 if gig else 2.15), (640, 2.45) if gig else (lontani[0], 2.75), (lontani[1], 4.2))):      # vicino foglie fini, lontano poche schede più grandi
        if liv == 3 and gig: break
        m = Maglia(seme); radici_vere(m, tronco[0], r0, (7, 5, 3, 0)[liv] if not gig else (11, 8, 6)[liv], seme, liv, not gig); tg = taglio*((1.35, 3.2, 5.5) if gig else tagli)[liv]
        R = tubi(m, P, G, r0, fine, taglio=tg, lobi=.75 if gig else 1.75, lati=((16, 12, 6, 3), (10, 5, 3, 3) if not gig else (7, 5, 3, 3), (7, 4, 3, 3) if gig else (4, 3, 3, 3), (3, 3, 3, 3))[liv]); suf = ('', '_l1', '_l2', '_l3')[liv]
        fatti.append(in_blender(m, nome+'_legno'+suf, ao_dist=1.5, campioni=24, minimo=.3))
        vero = R >= tg; su = np.zeros(len(P), int); dist = np.zeros(len(P))                       # per ogni punto dello scheletro: il ramo disegnato da cui nasce e quanto è lontano
        for i in range(1, len(P)): su[i] = i if vero[i] else su[G[i]]; dist[i] = 0 if vero[i] else dist[G[i]]+np.linalg.norm(P[i]-P[G[i]])
        D = dim*k; largo = P[:, 1] > tronco[-1][1]*sopra; utili = np.where(largo & (dist <= D*1.15) & ((~vero) | (R < np.quantile(R, .80))))[0]
        rr = np.random.default_rng(seme+7); fz = rr.uniform(0, 6.28, 6); W = 2.1/dim if not gig else 1.9; Q = P[utili]
        buco = np.sin(Q[:, 0]*W+fz[0])*np.sin(Q[:, 1]*W*1.3+fz[1])+np.sin(Q[:, 2]*W+fz[2])*np.sin((Q[:, 0]+Q[:, 1])*W*.8+fz[3]); C = np.array([n[:3] for n in nuvole]); tutto = C.mean(0)   # vuoti: si vedono cielo e rami
        utili = utili[buco < (-.34 if gig else .22)]; peso = .10+dist[utili]/D; figli = np.bincount(G[1:], minlength=len(P)); peso += (.25 if gig else .7)*(figli[utili] == 0); t = rr.choice(utili, q, p=peso/peso.sum()); base = su[t]; g = np.where(G[base] >= 0, G[base], 0)
        verso = P[t]-P[base]; lv = np.linalg.norm(verso, axis=1); cresce = P[base]-P[g]; cresce /= np.linalg.norm(cresce, axis=1)[:, None]+1e-9; d0 = np.where((lv > .15)[:, None], verso/(lv[:, None]+1e-9), cresce); fuori = P[base]-tutto; fuori /= np.linalg.norm(fuori, axis=1)[:, None]+1e-9
        dirz = d0+.45*fuori+rr.normal(0, .42, (q, 3))+A3(0, cade, 0); L = np.clip(lv+.45*D, D*.80, D*1.55)*rr.uniform(.82, 1.12, q); rosa = rr.random(q) < .30
        L[rosa] = D*rr.uniform(.75, 1.1, rosa.sum()); dirz[rosa] = rr.normal(size=(rosa.sum(), 3)); parti = [schede(P[base[s]], dirz[s], L[s], L[s]*(.92 if c == 0 else 1), rr, nuvole, np.full(s.sum(), ce), c, tutto) for s, ce, c in ((~rosa, 1, 0), (rosa, 3 if liv else 1, .42)) if s.any()]
        v, uv, nn, prof, alto = [np.concatenate(z) for z in zip(*parti)]
        sb = rr.normal(0, .42 if gig else .30, (q, 1, 3)); nn = nn*(.72 if gig else .85)+(m0 := v.mean(1)-tutto)[:, None]/np.linalg.norm(m0, axis=1)[:, None, None]*(.45 if gig else .25)+sb; nn /= np.linalg.norm(nn, axis=2, keepdims=True)      # ogni rametto prende la luce un po' a modo suo: niente palle lisce
        occ = np.clip(interno+.62*prof**1.4+.16*alto, .25, 1); fatti.append(foglie_blender(nome+'_foglie'+suf, v, uv, nn, occ, tinta+rr.uniform(-scarto, scarto, q)+.05*alto, .20+.16*np.clip(prof, 0, 1)))
    return fatti

def grumi(gruppi, seme, k=7):
    """Ogni gruppo della chioma e' fatto di qualche grumo tondo: (centro, raggi) dei grumi e a quale gruppo appartengono."""
    r = np.random.default_rng(seme); C, R, di = [], [], []
    for i, (x, y, z, a, b, c) in enumerate(gruppi):
        g0 = r.uniform(0, 6.283)
        for j in range(k):
            if j == 0: d, q = A3(0, .12, 0), .60
            else: g = g0+j/(k-1)*6.283+r.uniform(-.3, .3); u = r.uniform(.50, .88); d, q = A3(np.cos(g)*u, r.uniform(-.34, .46), np.sin(g)*u), r.uniform(.30, .60)
            C.append(A3(x, y, z)+d*A3(a, b, c)); R.append(A3(a, b*1.12, c)*q); di.append(i)
    return np.array(C), np.array(R), np.array(di)

def corona(seme, strati, largo=1., stretto=1.):
    """Gruppi della chioma a giri: (quanti, raggio, altezza, misura) per giro, ognuno un po' fuori posto. Tra un giro e l'altro passa il cielo."""
    r = np.random.default_rng(seme); G = []
    for n, rag, y, q in strati:
        a0 = r.uniform(0, 6.283)
        for i in range(n): a = a0+i/n*6.283+r.uniform(-.25, .25); u = rag*r.uniform(.82, 1.14); t = q*r.uniform(.86, 1.16); G.append((np.cos(a)*u*largo, y+r.uniform(-.38, .38), np.sin(a)*u*stretto, t, t*r.uniform(.66, .80), t*.96))
    return G

def palchi(seme, elenco, largo=1.):
    """Chioma a palchi separati: (angolo in gradi, distanza dal tronco, altezza, misura). Ogni palco sono sette gruppi piccoli, di taglia e altezza diverse, staccati quel tanto che basta; tra un palco e l'altro restano cielo e rami."""
    r = np.random.default_rng(seme); G = []
    for ang, rag, y, q in elenco:
        a = np.radians(ang); x0, z0 = np.cos(a)*rag*largo, np.sin(a)*rag; g0 = r.uniform(0, 6.283)
        for i in range(7): g = g0+i*2.4+r.uniform(-.4, .4); u = q*(.10 if i == 0 else r.uniform(.42, .92)); t = q*(.46 if i == 0 else r.uniform(.24, .42)); G.append((x0+np.cos(g)*u, y+(.22 if i == 0 else r.uniform(-.34, .26)-.10*u/q)*q, z0+np.sin(g)*u, t, t*r.uniform(.58, .82), t*r.uniform(.85, 1.05)))
    return G

def spargi(X, quanti, peso):
    """Sceglie `quanti` punti ben distribuiti, a partire dai piu' esterni."""
    k = [int(np.argmax(peso))]; d = np.linalg.norm(X-X[k[0]], axis=1)
    while len(k) < quanti: j = int(np.argmax(d*(.55+.45*peso))); k.append(j); d = np.minimum(d, np.linalg.norm(X-X[j], axis=1))
    return np.array(k)

def buio(P, C, R, quanti=22, forza=1.05):
    """Ombra cotta per profondita': quanta foglia c'e' tra il punto e il cielo, guardando in alto e di lato."""
    i = np.arange(quanti)+.5; y = 1-1.25*i/quanti; a = i*2.39996; q = np.sqrt(np.maximum(0, 1-y*y)); D = np.stack([np.cos(a)*q, y, np.sin(a)*q], -1); peso = .35+.65*np.clip(y+.25, 0, 1); L = np.zeros(len(P))
    for d, w in zip(D, peso/peso.sum()):
        o = (P[:, None]-C[None])/R[None]; e = d/R; A = (e*e).sum(1); B = (o*e[None]).sum(2); K = (o*o).sum(2)-1; g = np.maximum(B*B-A*K, 0)**.5; t0 = np.maximum((-B-g)/A, 0); t1 = np.maximum((-B+g)/A, 0); L += w*np.exp(-forza*(t1-t0).sum(1))
    return L

BUCHI = .60
def bucato(X, C, seme, scala=1.35):
    """Quanto e' vuoto un punto della chioma, 0..1: onde larghe come un braccio, sfasate in tre versi. Dove e' vuoto non nasce nessun rametto: il cielo passa anche dentro le masse."""
    f = np.random.default_rng(seme+77).uniform(0, 6.283, 9); x, y, z = (X*A3(1, 1.25, 1)*(4.2/scala)).T
    n = np.sin(x+f[0]+1.3*np.sin(y*.61+f[1]))*np.sin(y+f[2]+1.1*np.sin(z*.57+f[3]))+np.sin(z+f[4]+1.2*np.sin(x*.66+f[5]))*np.sin((x+y)*.7+f[6])+.55*np.sin(x*2.3+f[7])*np.sin((z-y)*2.1+f[8])
    return np.clip((n+1.2)/2.4, 0, 1)

def liscia(P, G, giri, base):
    """Nessun gomito: ogni nodo si avvicina alla media fra il padre e il figlio più lungo. Il tronco fino a `base` metri non si muove, e nemmeno le punte."""
    n = len(P); lung = np.zeros(n); figlio = np.full(n, -1)
    for i in range(n-1, 0, -1):
        if lung[i]+1 > lung[G[i]]: lung[G[i]] = lung[i]+1; figlio[G[i]] = i
    ok = (figlio >= 0) & (G >= 0); w = .5*np.clip((P[:, 1]-base)/1.2, 0, 1)*ok; P = P.copy()
    for _ in range(giri): P += (np.where(ok[:, None], (P[G]+P[figlio])/2, P)-P)*w[:, None]
    return P

def pieno(nome, gruppi, tronco, seme, r0, quante, dim, fine=.012, punti=1300, passo=.34, taglio=.030, tagli=(1, 2.7, 3.9, 7.), lontani=((360, 1.70), (170, 2.05), (54, 2.9)), rada=.27, gig=False, vuoti=None, frangia=(.62, 1.22)):
    """Albero a gruppi pieni: grumi tondi coperti di mazzi di foglie piccole. La luce segue i grumi (normali a sfera), non la scheda; l'ombra e' cotta per profondita'; tra un gruppo e l'altro restano cielo e rami."""
    r = np.random.default_rng(seme); C, R, di = grumi(gruppi, seme+3, 6 if gig else 5); G0 = np.array(gruppi); dentro = [(x, y-.12*b, z, a*.62, b*.62, c*.62) for x, y, z, a, b, c in gruppi]; P, G = cresci(dentro, tronco, r, punti, passo, ucci=.52); P = liscia(P, G, 26, tronco[-1][1]*.8); fatti = []; tutto = G0[:, :3].mean(0)
    f3 = r.uniform(0, 6.283, (3, 3)); on = np.stack([np.sin(P@A3(1.9, 1.3, 2.3)+f3[0, 0])+.5*np.sin(P@A3(-3.1, 2.7, 1.7)+f3[0, 1]), .7*np.sin(P@A3(2.3, .9, -2.1)+f3[1, 0]), np.sin(P@A3(-1.7, 1.6, 2.6)+f3[2, 0])+.5*np.sin(P@A3(2.9, -2.2, 3.3)+f3[2, 1])], 1); P = P+on*(.13 if gig else .10)*np.clip((np.hypot(P[:, 0], P[:, 2])-.35)/1.2, 0, 1)[:, None]  # i rami non sono barre: serpeggiano
    # ogni punta di ramo che resterebbe nuda riceve il suo grumo di foglie
    for t in P[np.setdiff1d(np.arange(len(P)), G)]:
        if np.sqrt((((t-C)/R)**2).sum(1)).min() > .60: C = np.vstack([C, t+A3(0, .10, 0)]); R = np.vstack([R, A3(.52, .40, .52)]); di = np.r_[di, np.argmin(((t-G0[:, :3])**2).sum(1))]
    if not gig:  # nessun ramo resta un palo: dove attraversa il cielo gli nascono rametti con poche foglie, un po' da una parte e un po' dall'altra
        for i in np.where(P[:, 1] > min(g[1] for g in gruppi)+.9)[0]:
            if np.sqrt((((P[i]-C)/R)**2).sum(1)).min() > 1.25: d = r.normal(size=3); d[1] = abs(d[1])*.6; d /= np.linalg.norm(d); C = np.vstack([C, P[i]+d*.26]); R = np.vstack([R, A3(.46, .34, .46)*r.uniform(.8, 1.25)]); di = np.r_[di, np.argmin(((P[i]-G0[:, :3])**2).sum(1))]
    if gig:  # i rami alti che attraversano il cielo senza una foglia si vestono: un grumo piccolo ogni tanto
        for i in np.where(P[:, 1] > 11.5)[0]:
            if np.hypot(P[i, 0], P[i, 2]) > 1.1 and np.sqrt((((P[i]-C)/R)**2).sum(1)).min() > 1.12: C = np.vstack([C, P[i]+A3(0, .12, 0)]); R = np.vstack([R, A3(.80, .58, .80)]); di = np.r_[di, np.argmin(((P[i]-G0[:, :3])**2).sum(1))]
    for liv, (q, k) in enumerate(((quante, 1.),)+tuple(lontani)):
        pt = []; m = Maglia(seme); radici_vere(m, tronco[0], r0, (11, 8, 6)[liv] if gig else (7, 5, 3, 0)[liv], seme, liv, gig); tubi(m, P, G, r0, fine, punte=pt, oltre=(3, 2, 1, 0)[liv], taglio=taglio*tagli[liv], lobi=.75 if gig else 1.75, lati=((16, 12, 6, 3), (10, 6, 3, 3), (7, 4, 3, 3))[liv] if gig else ((14, 10, 6, 3), (10, 5, 3, 3), (4, 3, 3, 3), (3, 3, 3, 3))[liv]); suf = ('', '_l1', '_l2', '_l3')[liv]
        fatti.append(in_blender(m, nome+'_legno'+suf, ao_dist=1.5, campioni=24, minimo=.3))
        rr = np.random.default_rng(seme+7+liv); D = dim*k; area = (R[:, 0]*R[:, 1]+R[:, 0]*R[:, 2]+R[:, 1]*R[:, 2])/3; pr = area/area.sum(); X, N = [], []
        while len(X) < q and liv == 0:
            i = rr.choice(len(C), p=pr); d = rr.normal(size=3); d /= np.linalg.norm(d)
            if d[1] < -.15 and rr.random() < .45: continue                                    # sotto meno foglie: si vedono i rami
            f = max(.30, 1-.42*D/2/R[i].mean()); p = C[i]+d*R[i]*f*rr.uniform(*frangia)
            if (np.sqrt((((p-C)/R)**2).sum(1)) < min(.62, f*.75)).any(): continue                          # sepolta dentro un altro grumo: non la vede nessuno
            if bucato(p[None], C, seme, 1.9 if gig else 1.35)[0] < (vuoti or (.46 if gig else BUCHI))*rr.uniform(.75, 1.2): continue                      # qui il cielo passa
            X.append(p); N.append((i, d))
        if liv == 0: X = np.array(X); di_ = np.array([n[0] for n in N]); d = np.array([n[1] for n in N]); vic = X, di_, d
        else:  # da lontano le stesse schede dell'albero vicino, scelte rade e tirate in dentro di quanto crescono: stessa sagoma, stessi gruppi, niente tende appese
            X, di_, d = vic; u = np.linalg.norm((X-G0[di[di_], :3])/G0[di[di_], 3:], axis=1); e = spargi(X, q, np.clip(u-.3, 0, 1)*np.where(d[:, 1] < -.3, .5, 1)); X, di_, d = X[e], di_[e], d[e]; X = X-d*np.minimum((D-dim)*.42, R[di_].mean(1)*.55)[:, None]
        # la scheda guarda in fuori, ma storta: di faccia riempie, di taglio non resta una riga. Da lontano si guarda sempre da terra: niente schede sdraiate
        n = d+rr.normal(0, (.62, .5, .4, .35)[liv], (q, 3)); n[:, 1] *= (1, .75, .55, .4)[liv]; n /= np.linalg.norm(n, axis=1)[:, None]; a = np.cross(n, rr.normal(size=(q, 3))); a /= np.linalg.norm(a, axis=1)[:, None]; b = np.cross(n, a); s = D*rr.uniform(.88, 1.12, q)/2
        v = np.stack([X-(a+b)*s[:, None], X+(a-b)*s[:, None], X+(a+b)*s[:, None], X+(b-a)*s[:, None]], 1); uq = np.array([[.004, .996], [.996, .996], [.996, .004], [.004, .004]])*.5; uv = np.repeat(uq[None], q, 0).copy()
        ra = rr.random(q) < rada if liv == 0 else np.ones(q, bool)                                                # rametti interi che escono dal bordo del gruppo; da lontano sono tutti così, e la foglia resta della stessa misura
        if ra.any(): e = d[ra]+rr.normal(0, .30, (ra.sum(), 3))+A3(0, .10, 0); e /= np.linalg.norm(e, axis=1)[:, None]; w = np.cross(e, rr.normal(size=(ra.sum(), 3))); w /= np.linalg.norm(w, axis=1)[:, None]; L = (D*(rr.uniform(1.15, 1.5, ra.sum()) if liv == 0 else rr.uniform(.92, 1.18, ra.sum())))[:, None]; b0 = X[ra]-e*L*(.52 if liv == 0 else .50); v[ra] = np.stack([b0-w*L*.5, b0+w*L*.5, b0+w*L*.5+e*L, b0-w*L*.5+e*L], 1); uv[ra] += A3(.5, 0)
        # ogni ramo disegnato finisce dentro il suo rametto: mai una punta nuda
        if pt and liv < 3:
            Tp = np.array([p_ for p_, _ in pt]); Td = np.array([d_ for _, d_ in pt]); su = Tp[:, 1] > min(g_[1]-g_[4] for g_ in gruppi)-.8; Tp, Td = Tp[su], Td[su]; Tp, Td = np.repeat(Tp, 2 if liv == 0 else 1, 0), np.repeat(Td, 2 if liv == 0 else 1, 0); z_ = len(Tp); e = Td+rr.normal(0, .22, (z_, 3)); e /= np.linalg.norm(e, axis=1)[:, None]; w = np.cross(e, rr.normal(size=(z_, 3))); w /= np.linalg.norm(w, axis=1)[:, None]; L = (D*(rr.uniform(1.15, 1.45, z_) if liv == 0 else rr.uniform(.9, 1.1, z_)))[:, None]; b0 = Tp-e*L*.38
            v = np.concatenate([v, np.stack([b0-w*L*.5, b0+w*L*.5, b0+w*L*.5+e*L, b0-w*L*.5+e*L], 1)]); uv = np.concatenate([uv, np.repeat((uq+A3(.5, 0))[None], z_, 0)]); vi = np.argmin(((Tp[:, None]-C[None])**2).sum(2), 1); di_ = np.r_[di_, vi]; X = np.vstack([X, Tp+e*L*.2]); print(nome, liv, 'punte', z_)
        q = len(v)
        V = v.reshape(-1, 3); cg = np.repeat(C[di_], 4, 0); rg = np.repeat(np.maximum(R[di_], .30), 4, 0); gg = np.repeat(G0[di[di_]], 4, 0); u1 = (V-cg)/rg; u2 = (V-gg[:, :3])/gg[:, 3:]; u3 = V-tutto; un = lambda x: x/np.maximum(np.linalg.norm(x, axis=1)[:, None], .35)
        nn = un(u1)*.62+un(u2)*.46+un(u3)*.14+A3(0, .10, 0)+np.repeat(rr.normal(0, .13, (q, 3)), 4, 0); nn /= np.linalg.norm(nn, axis=1)[:, None]
        occ = buio(V+un(u2)*.10, C, R); occ = np.clip((occ-.06)/.62, 0, 1)**.85; tg_ = np.random.default_rng(seme+5).uniform(-.06, .06, len(G0)); tin = .5+np.repeat(rr.uniform(-.05, .05, q)+tg_[di[di_]], 4)+.06*np.clip(u2[:, 1], -1, 1)
        fatti.append(foglie_blender(nome+'_foglie'+suf, v, uv, nn.reshape(-1, 4, 3), np.clip(.10+.90*occ, .1, 1).reshape(-1, 4), np.clip(tin, 0, 1).reshape(-1, 4), np.repeat(.20+.16*np.clip(np.linalg.norm(X-tutto, axis=1)/3.5, 0, 1), 4).reshape(-1, 4)))
    return fatti

def curva(a, ta, b, tb, passo):
    """Da a (che parte verso ta) fino a b (dove arriva andando verso tb): una curva morbida, a nodi ogni `passo` metri."""
    L = np.linalg.norm(b-a); n = max(3, int(L*1.08/passo)); u = np.linspace(0, 1, n+1)[:, None]; p1, p2 = a+unit(ta)*L*.38, b-unit(tb)*L*.34
    return (1-u)**3*a+3*(1-u)**2*u*p1+3*(1-u)*u*u*p2+u**3*b

def ramato(nome, tronco, r0, rami, seme, dim, per_getto=7, getti=9, sotto=0, passo=.30, lontani=((190, 1.62), (105, 2.0), (42, 2.9)), tagli=(.007, .034, .070, .125), apre=1., gig=False, cala=.60):
    """Albero disegnato a partire dai rami, come nella tavola di Daniele: pochi rami grandi in vista, ognuno porta UN ciuffo sulla punta; fra un ciuffo e l'altro passa il cielo e in mezzo non c'è niente.
    rami = [(padre, dove, centro del ciuffo, (largo, alto), quanto grosso)]: padre -1 = tronco, altrimenti l'indice del ramo da cui nasce; `dove` 0..1 lungo il padre."""
    r = np.random.default_rng(seme); P, G, R = [], [], []; vie = []
    def stendi(V, padre, r1, r2, pot=.85):
        """aggiunge i nodi di V (il primo sta già sul padre) e torna gli indici"""
        ix = [padre]; n = len(V)-1
        for k in range(1, n+1): P.append(V[k]); G.append(ix[-1]); R.append(r2+(r1-r2)*(1-k/n)**pot); ix.append(len(P)-1)
        return ix
    T = [A3(*q) for q in tronco]; V = [T[0]]
    for a, b in zip(T[:-1], T[1:]): n = max(1, round(np.linalg.norm(b-a)/passo)); V += [a+(b-a)*k/n for k in range(1, n+1)]
    V = np.array(V); W = V.copy()
    for _ in range(6): W[1:-1] = (W[:-2]+W[2:]+2*W[1:-1])/4
    P.append(W[0]); G.append(-1); R.append(r0); alti = stendi(W, 0, r0, r0*cala, 1.); tr = alti
    C0 = np.array([c for _, _, c, _, _ in rami], float); tutto = C0.mean(0); An, Ad, Ac, Au = [], [], [], []          # appigli delle schede: dove, verso dove, di quale ciuffo, quanto in punta
    for b, (pa, dove, c, (la, al), gr) in enumerate(rami):
        base = tr if pa < 0 else vie[pa]; j = base[int(round(dove*(len(base)-1)))]; c = A3(*c); a = P[j]; su = unit(P[j]-P[G[j]]) if G[j] >= 0 else A3(0, 1, 0); d = c-a; fuori = unit(A3(d[0], 0, d[2])+1e-6)
        ultimo = pa < 0 and dove > .97 and np.hypot(d[0], d[2]) < .35*np.linalg.norm(d); V = curva(a, su if ultimo else su*.55+unit(d)*.75+fuori*.25, c+unit(d)*la*.25, unit(d)*.8+A3(0, .55, 0)+fuori*.2, passo)
        n = len(V); s = np.linspace(0, 1, n); x = unit(np.cross(d, A3(0, 1, 0))+1e-6); y = unit(np.cross(d, x)); L = np.linalg.norm(d); f = r.uniform(0, 6.28, 4); w = np.sin(np.pi*s)[:, None]*L*.040*apre     # non è una barra: serpeggia
        V = V+w*(np.sin(s*7.5+f[0])+.5*np.sin(s*15+f[1]))[:, None]*x+w*(np.sin(s*6.3+f[2])+.5*np.sin(s*13+f[3]))[:, None]*y; V[0] = a
        rb = min(R[j]*.86, r0*gr); ix = stendi(V, j, rb, .012 if not gig else .018, .72); vie.append(ix); g0 = r.uniform(0, 6.28)
        def getto(j0, dirz, lu, r1, liv):
            p0 = P[j0]; V = curva(p0, unit(P[j0]-P[G[j0]])*.5+dirz, p0+dirz*lu, dirz+A3(0, .06, 0)+r.normal(0, .34, 3), passo*.8); ii = stendi(V, j0, r1, .006, .8); m = len(ii)
            for q in range(1, m):
                u = q/(m-1)
                if u < (.30 if liv else .42): continue
                for _ in range(max(1, round(per_getto/(m*.65)))): An.append(P[ii[q]]); Ad.append(unit(unit(P[ii[q]]-P[ii[q-1]])*(.30+.35*u)+r.normal(0, .72, 3)*A3(1, .8, 1))); Ac.append(b); Au.append(u)
            return ii
        asse = unit(V[-1]-V[int(n*.55)])
        for k in range(getti):
            u = .58+.42*((k+.5)/getti)**.8; j0 = ix[min(n-1, int(round(u*(n-1))))]; g = g0+k*2.4+r.uniform(-.35, .35); e1 = unit(np.cross(asse, A3(.1, 1, .05))); e2 = np.cross(asse, e1); lato = e1*np.cos(g)+e2*np.sin(g); dirz = unit(lato*(1.15-.75*(u-.58)/.42)+asse*.45+A3(0, .12, 0)); dirz[1] *= al/la*(1.15 if dirz[1] > 0 else .85)
            ii = getto(j0, dirz, la*r.uniform(*((.55, 1.32) if gig else (.70, 1.12)))*(1.08-.22*(u > .92)), min(.55*R[j0], .05 if not gig else .085)+.006, 0)
            for h in range(sotto): k0 = ii[int(len(ii)*r.uniform(.35, .85))]; e = unit(dirz*.8+r.normal(0, .62, 3)*A3(1, .7, 1)+A3(0, .15, 0)); getto(k0, e, la*r.uniform(.32, .55), .022, 1)
    P, G, R = np.array(P), np.array(G), np.array(R); An, Ad, Ac, Au = np.array(An), np.array(Ad), np.array(Ac), np.array(Au); fatti = []; RR = np.array([(la, al, la) for _, _, _, (la, al), _ in rami], float)
    CC, CR = [], []                                                                                                 # ombra: piccoli grumi attorno agli appigli veri, non una palla per ciuffo
    for b in range(len(rami)): X = An[Ac == b]; k = spargi(X, min(7, len(X)), np.linalg.norm(X-X.mean(0), axis=1)); CC += list(X[k]); CR += [(RR[b]*.40)]*len(k)
    CC, CR = np.array(CC), np.array(CR); print(nome, 'appigli', len(An), 'nodi', len(P))
    for liv, (q, k) in enumerate(((len(An), 1.),)+tuple(lontani)):
        if liv: q = min(q, len(An))
        Rl = R.copy()
        if liv: # da lontano i rami sottili spariscono, ma quello che regge il ciuffo no: senza, il ciuffo restava sospeso nel vuoto
            for ix in vie: v_ = np.array(ix[1:max(2, int(len(ix)*.72))]); Rl[v_] = np.maximum(Rl[v_], tagli[liv]*1.02)
        rr = np.random.default_rng(seme+7+liv); m = Maglia(seme); radici_vere(m, tronco[0], r0, (11, 8, 6)[liv] if gig else (7, 5, 3, 0)[liv], seme, liv, gig)
        tubi(m, P, G, r0, .012, raggi=Rl, salto=(2, 2, 4, 6)[liv], oltre=(0, 2, 1, 0)[liv], taglio=tagli[liv], lobi=.75 if gig else 1.75, lati=((16, 12, 7, 3), (10, 6, 4, 3), (7, 4, 3, 3))[liv] if gig else ((14, 9, 6, 3), (10, 5, 3, 3), (4, 3, 3, 3), (3, 3, 3, 3))[liv]); suf = ('', '_l1', '_l2', '_l3')[liv]
        fatti.append(in_blender(m, nome+'_legno'+suf, ao_dist=1.5, campioni=24, minimo=.3)); e = np.arange(len(An)) if q == len(An) else spargi(An, q, .4+.6*Au); X, d, b = An[e], Ad[e], Ac[e]; q = len(e)
        D = dim*k; ram = (rr.random(q) < .62) if liv == 0 else np.ones(q, bool); L = D*rr.uniform(.90, 1.15, q)*np.where(ram & (liv == 0), 1.08, 1.); dd = d+rr.normal(0, .12, (q, 3)); dd[:, 1] *= (1, .9, .75, .6)[liv]; dd /= np.linalg.norm(dd, axis=1)[:, None]
        w = np.cross(dd, rr.normal(size=(q, 3))); w /= np.linalg.norm(w, axis=1)[:, None]; b0 = X-dd*(L*np.where(ram, (.06, .30, .36, .42)[liv], .45))[:, None]; h = (w.T*L*.5).T; e_ = (dd.T*L).T; v = np.stack([b0-h, b0+h, b0+h+e_, b0-h+e_], 1)
        uv = np.repeat((np.array([[.004, .996], [.996, .996], [.996, .004], [.004, .004]])*.5)[None], q, 0).copy(); uv[ram] += A3(.5, 0)
        V = v.reshape(-1, 3); cb = np.repeat(b, 4); Cb = np.array([An[Ac == z].mean(0) for z in range(len(rami))]); un = lambda x: x/np.maximum(np.linalg.norm(x, axis=1)[:, None], .35); u2 = (V-Cb[cb])/RR[cb]; u3 = V-tutto
        nn = un(u2)*.80+un(u3)*.22+A3(0, .16, 0)+np.repeat(dd*.25+rr.normal(0, .15, (q, 3)), 4, 0); nn /= np.linalg.norm(nn, axis=1)[:, None]
        occ = np.clip((buio(V+un(u2)*.12, CC, CR, forza=.80)-.10)/.62, 0, 1)**.85; tg_ = np.random.default_rng(seme+5).uniform(-.06, .06, len(rami)); tin = .5+np.repeat(rr.uniform(-.05, .05, q)+tg_[b], 4)+.06*np.clip(u2[:, 1], -1, 1)
        fatti.append(foglie_blender(nome+'_foglie'+suf, v, uv, nn.reshape(-1, 4, 3), np.clip(.12+.88*occ, .1, 1).reshape(-1, 4), np.clip(tin, 0, 1).reshape(-1, 4), np.repeat(.20+.16*np.clip(np.linalg.norm(X-tutto, axis=1)/(3.5 if not gig else 9), 0, 1), 4).reshape(-1, 4)))
    return fatti

def albero_secco():
    """Vecchio albero spezzato dal fulmine: solo rami, da mettere vicino alla tana."""
    N = [(-1.9, 4.6, .3, 1.0, .9, .9), (1.7, 5.4, -.4, 1.0, 1.0, .9), (.3, 7.0, .3, .8, 1.0, .8), (-.6, 4.2, -1.5, .8, .6, .7), (2.9, 4.0, .8, .7, .5, .6)]
    P, G = cresci(N, [(0, -.3, 0), (.25, 1.1, .1), (-.10, 2.3, 0), (.30, 3.4, -.1)], np.random.default_rng(61), 420, .30, 5., .5); f = []
    for liv in (0, 1):
        m = Maglia(61); radici_vere(m, (0, -.3, 0), .42, 8-3*liv, 61, liv, True); tubi(m, P, G, .42, .010, esp=2.0, lobi=1.75, taglio=(.012, .045)[liv], lati=((14, 10, 6, 4), (10, 5, 4, 3))[liv])
        q = np.linspace(0, 2*np.pi, 8)[:-1]; m.spazza([(.28, 3.2, -.1), (.42, 4.0, -.2), (.40, 4.5, -.25)], np.stack([.24*np.cos(q), .24*np.sin(q)], -1), 'corteccia', scala=[1, .72, .16], tinta=.5, uvs=(.5, .5)); f.append(in_blender(m, 'albero_secco'+('_l1' if liv else ''), ao_dist=1.5, campioni=24, minimo=.3))
    return f

def gigante():
    """L'albero della piazza, misurato sulla tavola: tronco largo un undicesimo della chioma, forcella bassa, tre rami maestri spessi mezzo tronco e quattordici ciuffi staccati (x lungo lo schermo di chi arriva in piazza)."""
    T = [(0, -.3, 0), (-.12, 1.0, 0), (-.32, 2.6, .05), (-.05, 4.1, 0), (.55, 5.7, -.05)]
    rami = [(-1, 1., (2.5, 15.9, .3), (1.9, 1.5), .66),        # la cima
            (-1, .80, (-4.1, 11.9, .9), (2.0, 1.45), .58),     # il ramo maestro di sinistra
            (-1, .94, (6.1, 9.2, -.5), (1.9, 1.15), .56),      # quello di destra, lungo
            (-1, .62, (-8.0, 8.6, -.4), (1.8, 1.05), .40),     # il ramo basso di sinistra
            (0, .46, (-.7, 16.3, 1.0), (1.6, 1.3), .30),
            (0, .50, (5.4, 14.6, -1.0), (1.8, 1.2), .30),
            (1, .52, (-5.6, 15.3, -1.5), (1.7, 1.3), .30),
            (1, .42, (-7.6, 12.2, 1.6), (1.7, 1.05), .27),
            (2, .55, (8.7, 7.6, -1.6), (1.5, .90), .24),
            (2, .42, (7.9, 12.0, 1.3), (1.6, 1.1), .27),
            (3, .45, (-3.0, 7.0, 2.6), (1.35, .85), .22),
            (0, .28, (1.5, 10.6, 3.6), (1.5, 1.0), .24),
            (1, .36, (-2.0, 11.0, -4.8), (1.8, 1.1), .28),
            (2, .34, (3.6, 11.4, -4.8), (1.7, 1.1), .28)]
    return ramato('albero_gigante', T, .95, rami, 11, .92, per_getto=6, getti=9, sotto=3, passo=.42, lontani=((1500, 1.42), (640, 1.95)), tagli=(.032, .095, .150), gig=True, cala=.80)
def medio_a():
    T = [(0, -.2, 0), (.10, 1.0, 0), (-.06, 2.0, .08), (.14, 2.9, 0), (.22, 3.5, -.05)]
    rami = [(-1, 1., (.5, 9.7, .1), (1.45, 1.25), .60), (-1, .86, (-3.0, 6.9, .7), (1.5, .95), .50), (-1, .93, (3.3, 6.6, -.7), (1.55, .90), .50), (0, .40, (-1.5, 8.6, -1.9), (1.2, .90), .34), (0, .34, (2.0, 8.4, 1.9), (1.2, .90), .34), (1, .36, (-2.0, 5.2, 3.1), (1.15, .70), .30), (2, .34, (1.9, 5.5, -3.3), (1.2, .70), .30)]
    return ramato('albero_a', T, .32, rami, 21, .82, per_getto=7, getti=9)
def medio_b():
    T = [(0, -.2, 0), (-.13, .9, .05), (.10, 1.9, 0), (-.04, 2.7, -.08), (-.22, 3.3, 0)]
    rami = [(-1, 1., (-1.2, 9.6, .3), (1.4, 1.15), .60), (-1, .84, (3.8, 6.3, .5), (1.5, .85), .52), (-1, .92, (-4.0, 6.0, -.6), (1.4, .80), .48), (0, .34, (1.7, 8.5, -1.9), (1.15, .80), .35), (1, .34, (1.7, 5.4, 3.7), (1.1, .65), .30), (2, .36, (-1.9, 5.3, -3.7), (1.1, .65), .30)]
    return ramato('albero_b', T, .34, rami, 33, .82, per_getto=7, getti=9)
def cespuglio():
    """Tre forme: a cespo irregolare, b basso e largo, c arbusto alto. Tutti fatti di verghe che partono da terra, ognuna con i suoi rametti: mai palle lisce."""
    fatti = []
    # verghe, apertura (0 dritte, 1 sdraiate), lunghezze, rametti e misura per i due dettagli, schiacciamento
    forme = dict(a=(15, (.30, 1.05), (.55, 1.20), ((96, .42), (30, .72)), .82), b=(17, (.45, 1.15), (.45, .95), ((100, .38), (30, .64)), .60), c=(11, (.25, .75), (.80, 1.45), ((84, .55), (26, .95)), 1.))
    for f, (nv, ap, lu, det, sc) in forme.items():
        rv = np.random.default_rng(31+ord(f)); vg = []; storto = rv.uniform(0, 6.28)
        for i in range(nv): a = i*2.4+rv.uniform(-.5, .5); l = rv.uniform(*lu)*(1+.28*np.sin(a+storto)); u = rv.uniform(*ap); vg.append((A3(np.cos(a)*.09, 0, np.sin(a)*.09), A3(np.cos(a)*u*l*.8, l*sc, np.sin(a)*u*l*.8)))
        cima = max(e[1] for _, e in vg); N = [(0, cima*.45, 0, .9, cima*.6, .9)]
        for k, (q, L0) in enumerate(det):
            r = np.random.default_rng(47+k+ord(f)); P, D, L, T = [], [], [], []
            for i in range(q):
                b, e = vg[i % nv]; punta = i < nv; t = .74 if punta else r.uniform(.22, .92)**.85; p = b+(e-b)*t; p[1] = max(.02, p[1]-.12*t*t*sc)
                D.append(unit(e-b)*(.95 if punta else .50)+r.normal(0, .46, 3)*(not punta)+A3(0, .12 if punta else .42, 0)); P.append(p); L.append(L0*r.uniform(.70, 1.15)*(1.12 if punta else 1-.25*t)); T.append(t)
            P, D, L, T = map(np.array, (P, D, L, T)); v, uv, nn, prof, alto = schede(P, D, L, L*.80, r, N, np.full(q, 1), 0, A3(0, .2, 0)); v[..., 1] = np.maximum(v[..., 1], -.05)
            nn = nn+r.normal(0, .30, (q, 1, 3)); nn /= np.linalg.norm(nn, axis=2, keepdims=True); h = v[..., 1].mean(1)/cima
            fv, fu = [], []                                                              # i fusti: due strisce in croce col rametto dell'atlante, così nessun ciuffo resta staccato
            for i, (b, e) in enumerate(vg[:nv if not k else 8]):
                c = b+(e-b)*.86; c[1] -= .07*sc; b = b-A3(0, .10, 0); d = unit(c-b); s1 = unit(np.cross(d, A3(np.sin(i), .1, np.cos(i))))
                for lt in ((s1, np.cross(d, s1)) if not k else (s1,)): z = lt*(.023 if not k else .040); fv.append([b-z, b+z, c+z*.7, c-z*.7]); fu.append([[.745, .496], [.765, .496], [.787, .385], [.767, .385]])
            ns = len(fv); v = np.concatenate([v, np.array(fv)]); uv = np.concatenate([uv, np.array(fu)]); nn = np.concatenate([nn, np.tile(A3(0, 1, 0), (ns, 4, 1))]); h = np.r_[h, np.full(ns, .30)]; T = np.r_[T, np.full(ns, .3)]; q += ns
            fatti.append(foglie_blender(f'cespuglio_{f}_foglie'+('_l1' if k else ''), v, uv, nn, np.clip(.10+.80*h+.18*T, .10, 1), np.r_[.50+r.uniform(-.15, .15, q-ns), np.full(ns, .95)], np.clip(.08+.22*h, 0, .4), 1.))
    return fatti

def felce():
    """Felce del sottobosco: fronde ad arco che escono tutte dallo stesso cespo."""
    r = np.random.default_rng(88); V, U, N, O, T, W = [], [], [], [], [], []
    for i in range(9):
        a = i/9*6.283+r.uniform(-.25, .25); u = A3(np.cos(a), 0, np.sin(a)); l = A3(-u[2], 0, u[0]); L = r.uniform(.62, .95); al = r.uniform(.30, .46); w = L*.24; p = [u*.02+A3(0, -.03, 0), u*L*.42+A3(0, al, 0), u*L+A3(0, al*.72, 0)]
        for k in (0, 1):
            A, B = p[k], p[k+1]; V.append(np.array([A-l*w, A+l*w, B+l*w, B-l*w])); t0, t1 = 1-k*.5, .5-k*.5; q = np.array([[.004, t0], [.996, t0], [.996, t1], [.004, t1]]); q[:, 1] = np.clip(q[:, 1], .004, .996); U.append((q+np.array([0, 1]))*.5); n = unit(A3(0, 1, 0)+u*(.1+.5*k)); N.append(np.repeat(n[None], 4, 0)); O.append(.55+.4*k); T.append(.50+r.uniform(-.1, .1)); W.append(.06+.14*k)
    return [foglie_blender('felce', np.array(V), np.array(U), np.array(N), O, T, W)]

def spacca(P, N, seme, amp, scale=((5.6, 9.5, 1.25, .55), (1.9, 2.5, .34, .16)), strato=4.3):
    """Parete vera da vicino: colonne e blocchi con facce piane inclinate a caso e fessure in mezzo, a due grandezze."""
    q = np.random.default_rng(seme+900); d = np.zeros(len(P))
    for (lx, ly, a, fess) in scale:
        X = (P+1.1*np.stack([onde3(P, .16/lx*5, seme+31, 2), onde3(P, .16/lx*5, seme+32, 2), onde3(P, .16/lx*5, seme+33, 2)], -1)*lx*.3)/A3(lx, ly, lx); lo = np.floor(X.min(0))-1; hi = np.ceil(X.max(0))+1; g = np.stack(np.meshgrid(*[np.arange(l, h) for l, h in zip(lo, hi)], indexing='ij'), -1).reshape(-1, 3); C = g+q.uniform(.08, .92, g.shape)
        dist, i = cKDTree(C).query(X, k=5); sp = q.uniform(-1, 1, len(C)); inc = q.normal(0, .42, (len(C), 3)); bordo = dist[:, 1]-dist[:, 0]; w = np.exp(-(dist-dist[:, :1])*9.); w /= w.sum(1)[:, None]   # facce fuse una nell'altra: a bordi netti la parete sembrava carta stropicciata
        d += a*(w*(sp[i]*.75+((X[:, None]-C[i])*inc[i]).sum(2))).sum(1)-fess*.8*liscio(.16, .0, bordo)*liscio(-.02, .30, onde3(P, .11, seme+35, 2))
    y = P[:, 1]+1.5*onde3(P, .07, seme+37, 2); st = np.abs(((y/strato) % 1)-.5)*2; d += .17*strato*liscio(.25, .8, st)*(.3+.7*liscio(-.2, .3, onde3(P, .05, seme+38, 2)))+.10*onde3(P, 1.1, seme+39, 3)
    return P+N*(d*amp)[:, None]

def pinnacolo_vicino(nome, seme, H, R, sat, quanti, lontano=False):
    """La stessa sagoma del pinnacolo di sfondo, scolpita per chi ci cammina accanto (in basso fitta, in alto si semplifica)."""
    G = pinnacolo(nome, seme, H, R, sat, 380, 230, griglie=True); print('sched guglie', nome, [[round(float(cx), 1), round(float(cz), 1), round(float(np.quantile(np.hypot(P[12, :, 0]-cx, P[12, :, 2]-cz), .75)), 1)] for P, cx, cz, h, pe in G], flush=True); pezzi, piante = [], []; r = np.random.default_rng(seme+70)
    for t, (P, cx, cz, h, pende) in enumerate(G):
        kk, nn = P.shape[0], P.shape[1]-1; Q = P[:, :-1]; dx = np.roll(Q, -1, 1)-np.roll(Q, 1, 1); dy = np.gradient(Q, axis=0); N = np.cross(dx, dy); N /= np.linalg.norm(N, axis=-1, keepdims=True)+1e-9
        X = Q.reshape(-1, 3); Nn = N.reshape(-1, 3); X2 = spacca(X, unit_(Nn*A3(1, .35, 1)), seme*13+t, 1., ((8.5, 30, 3.0, 2.2), (3.6, 9, .9, .7)), 11.) if lontano else spacca(X, unit_(Nn*A3(1, .35, 1)), seme*13+t, .25+.75*liscio(46, 24, X[:, 1]))
        if not lontano:                                                                 # l'acqua mangia gli orli sottili: niente labbra di roccia strappate come carta
            Z = X2.reshape(kk, nn, 3).copy()
            for _ in range(5): L = (np.roll(Z, 1, 1)+np.roll(Z, -1, 1)+np.concatenate([Z[:1], Z[:-1]])+np.concatenate([Z[1:], Z[-1:]]))/4; Z[1:-1] += .5*(L-Z)[1:-1]
            X2 = Z.reshape(-1, 3)
        i, j = np.meshgrid(np.arange(kk-1), np.arange(nn), indexing='ij'); a = i*nn+j; b = i*nn+(j+1) % nn; F = np.concatenate([np.stack([a, b, b+nn], -1).reshape(-1, 3), np.stack([a, b+nn, a+nn], -1).reshape(-1, 3)])
        dentro = np.zeros(len(X), bool)                                                # le parti dentro un'altra guglia non si vedono: via
        for t2, (P2, cx2, cz2, h2, pe2) in enumerate(G):
            if t2 == t: continue
            v = np.clip((X[:, 1]+3)/h2, 0, 1.2); ax = cx2+pe2[0]*np.clip(v, 0, 1)**1.4*h2; az = cz2+pe2[1]*np.clip(v, 0, 1)**1.4*h2; an = (np.arctan2(X[:, 0]-ax, X[:, 2]-az)/(2*np.pi)) % 1; k2, n2 = P2.shape[0]-1, P2.shape[1]-1; ri = np.clip((v*k2).astype(int), 0, k2); S_ = P2[ri, (an*n2).astype(int) % n2]; dentro |= (v < 1) & (np.hypot(X[:, 0]-ax, X[:, 2]-az) < np.hypot(S_[:, 0]-ax, S_[:, 2]-az)-5.)
        F = F[~dentro[F].all(1)]; usa = np.unique(F); m_ = np.full(len(X), -1); m_[usa] = np.arange(len(usa)); pezzi.append((X2[usa], m_[F]))
        Z = X2.reshape(kk, nn, 3); M = np.cross(np.roll(Z, -1, 1)-np.roll(Z, 1, 1), np.gradient(Z, axis=0)); M /= np.linalg.norm(M, axis=-1, keepdims=True)+1e-9; ok = np.where((M[..., 1].ravel() > .62) & ~dentro & (X[:, 1] > (22 if lontano else 1)))[0]; piante += [(*X2[o], *Nn[o]) for o in r.permutation(ok)[:4000]]
    ob = pietre_blender(nome, pezzi, quanti if lontano else (('', quanti),), ao_dist=16. if lontano else 7., minimo=.14, suolo=False); presi = []
    for p in r.permutation(np.array(piante)):
        if presi and np.min(np.linalg.norm(np.array(presi)[:, :3]-p[:3], axis=1)) < (2.0 if lontano else 1.5): continue
        presi.append(p)
        if len(presi) >= (620 if lontano else 290): break
    if lontano: P_ = np.array(presi); d = {o.name.split('_')[-1]: o for o in ob}; return ob+[chiome_pinnacolo(nome+'_foglie', aggancia(P_, d['l1']), seme, .95), chiome_pinnacolo(nome+'_foglie_l1', aggancia(P_[::3], d['l2']), seme, 1.45), chiome_pinnacolo(nome+'_foglie_l2', aggancia(P_[::6], d['l2']), seme, 2.0)]
    return ob+[chiome_pinnacolo(nome+'_foglie', aggancia(np.array(presi), ob[0]), seme, .66, 4)]

def aggancia(P, ob):
    """Sposta ogni pianta sul punto più vicino della roccia davvero disegnata a quel dettaglio: niente ciuffi nel vuoto."""
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    me = ob.data; T = BVHTree.FromPolygons([v.co for v in me.vertices], [tuple(p.vertices) for p in me.polygons]); Q = np.array(P); buoni = []
    for i, p in enumerate(Q):
        c, n, _, d = T.find_nearest(Vector((p[0], -p[2], p[1])))
        if c is not None and d < 3.5: Q[i, :3] = (c.x, c.z, -c.y); buoni.append(i)
    return Q[buoni]

def unit_(v): return v/(np.linalg.norm(v, axis=-1, keepdims=True)+1e-9)

def pinnacolo(nome, seme, H, R, sat, n=68, k=42, griglie=False):
    """Massiccio: una guglia grande e guglie minori addossate, pareti ripide con striature verticali, cenge e cima tonda."""
    m = Maglia(seme); r = np.random.default_rng(seme); appoggi = []; cime = []; tutte = []
    def guglia(cx, cz, h, ra, sd, nn, kk, pende):
        a = np.linspace(0, 1, nn+1); v = np.linspace(0, 1, kk+1); A, V_ = np.meshgrid(a, v); u = A % 1; w = (V_*.999)*.5
        g = .60+.40*(1-V_)**1.5; g = g*np.clip(1-V_**4.2, 0, 1)**.55+.24*(1-V_)**5                                            # spalle larghe e base che si allarga
        col = fbm(u, w, 4, 2, 4, sd, .5); fes = fbm(u, w, 7, 3, 5, sd+3, .55, True); stri = fbm(u, w, 30, 5, 3, sd+21, .6); q = V_*7+1.5*fbm(u, w, 3, 2, 3, sd+6); scal = (q % 1); ter = liscio(.0, .75, scal)-scal
        gr = fbm(u, w, 26, 22, 3, sd+9); rr = ra*g*(1+.34*col-.24*liscio(.45, .88, fes)+.06*stri-.17*ter+.06*gr); y = h*V_*(1+.10*fbm(u, w, 3, 2, 3, sd+31)*V_)
        X = cx+pende[0]*V_**1.4*h+rr*np.sin(2*np.pi*A); Z = cz+pende[1]*V_**1.4*h+rr*np.cos(2*np.pi*A); P = np.stack([X, y-3, Z], -1); P[:, -1] = P[:, 0]; cime.append(P[-1, 0]); tutte.append((P, cx, cz, h, pende))
        if griglie: return
        dx = np.gradient(P, axis=1); dy = np.gradient(P, axis=0); N = np.cross(dx, dy); N /= np.linalg.norm(N, axis=-1, keepdims=True)+1e-9; ny = N[..., 1]
        verde = np.clip(.16+.95*liscio(.16, .50, ny)+.34*fbm(u, w, 7, 6, 4, sd+12)+.35*(1-V_)**3-.15*liscio(.5, .8, fes), 0, .96)
        m.rete(P, np.zeros((*A.shape, 2)), 'roccia', verde)
        for i in range(1, kk-1):
            for j in range(nn):
              if P[i, j, 1] > 22: appoggi.append((*P[i, j], ny[i, j], V_[i, j]*h/H, float(V_[i, j] > .86), N[i, j, 0], N[i, j, 2]))
    guglia(0, 0, H, R, seme, n, k, (r.uniform(-.03, .03), r.uniform(-.03, .03)))
    for i in range(sat):
        a = i/sat*6.283+r.uniform(-.5, .5); d = R*r.uniform(.62, 1.05); h = H*r.uniform(.34, .80); guglia(d*np.cos(a), d*np.sin(a), h, R*r.uniform(.36, .56), seme*7+i, n//2, k//2+4, (r.uniform(-.05, .05), r.uniform(-.05, .05)))
    if griglie: return tutte
    ob = in_blender(m, nome, ao_dist=H*.20, campioni=24, minimo=.22, piega=70); me = ob.data
    A_ = np.array(appoggi); r2 = np.random.default_rng(seme+1); pr = np.clip((A_[:, 3]-.18)/.35, 0, 1)*.9+A_[:, 5]*.8+.045; presi = []
    for i in r2.permutation(len(A_)):
        p = A_[i]
        if r2.random() > pr[i]: continue
        dmin = 1.9 if p[5] else 2.5
        if presi and np.min(np.linalg.norm(np.array(presi)[:, :3]-p[:3], axis=1)) < dmin: continue
        presi.append(p)
        if len(presi) >= 600: break
    return ob, np.array(presi)

def chiome_pinnacolo(nome, P, seme, k0=1., k=3):
    """Arbusti e pinetti aggrappati: ogni ciuffo parte dalla pietra e sale verso fuori, mai sospeso."""
    r = np.random.default_rng(seme); V, U, N, O, T = [], [], [], [], []
    for p in P:
        n = A3(p[3], p[4], p[5]) if P.shape[1] == 6 else A3(p[6], p[3], p[7]); s = r.uniform(.62, 1.25)*k0*(1.15 if P.shape[1] > 6 and p[5] else 1); h = 3.3*s; c = p[:3]-n*.22*s; su_ = unit(n*.55+A3(0, 1, 0)); a = r.uniform(0, 6.283); t1 = unit(np.cross(su_, A3(np.cos(a), .1, np.sin(a)))); t2 = np.cross(su_, t1)
        an = a+np.arange(k)/k*6.283; D = su_+(t1*np.cos(an)[:, None]+t2*np.sin(an)[:, None])*r.uniform(.25, .75, (k, 1)); nuv = [(*(c+su_*h*.45), 1.6*s, 1.7*s, 1.6*s)]
        v, u, nn, prof, alto = schede(np.repeat(c[None], k, 0), D, h*r.uniform(.8, 1.2, k), h*r.uniform(.9, 1.15, k), r, nuv, r.choice((0, 3), k), 0, c-su_*s); V.append(v); U.append(u); N.append(nn); O.append(np.clip(.66+.3*r.random(k), 0, 1)); T.append(.47+r.uniform(-.13, .13, k))
    return foglie_blender(nome, np.concatenate(V), np.concatenate(U), np.concatenate(N), np.concatenate(O), np.concatenate(T), np.zeros(sum(len(x) for x in V)))

def pinnacoli():
    import bpy
    o = []
    for n, s, H, R, sat in (('pinnacolo_a', 3, 100, 34, 5), ('pinnacolo_b', 8, 104, 38, 6), ('pinnacolo_c', 14, 72, 24, 4)):
        ob, P = pinnacolo(n, s, H, R, sat); bpy.data.objects.remove(ob); o += pinnacolo_vicino(n, s, H, R, sat, (('_l1', 4800), ('_l2', 2000), ('_l3', 800)) if n[-1] == 'c' else (('', 13500), ('_l1', 5000), ('_l2', 2300), ('_l3', 950)), True)
    for n, s, H, R, sat, q in (('b', 8, 104, 38, 6, 20500), ('c', 14, 72, 24, 4, 17500)): o += pinnacolo_vicino('parete_'+n, s, H, R, sat, q)
    return o

def sfera(liv):
    import bmesh
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=liv, radius=1); V = np.array([v.co for v in b.verts]); F = np.array([[v.index for v in f.verts] for f in b.faces]); b.free(); return V, F

def onde3(P, f, seme, ottave=4, resa=.5):
    """Rumore nello spazio, senza cuciture."""
    from mathutils import noise, Vector
    o = np.random.default_rng(seme).uniform(-50, 50, 3); t = np.zeros(len(P)); a = 1.; s = 0
    for k in range(ottave): t += a*np.array([noise.noise(Vector(p)) for p in P*f*2**k+o]); s += a; a *= resa
    return t/s

def sasso_vero(seme, forma, piani=9, duro=9., ruga=.10, strati=.05, giu=-.80, gonna=False, liv=5):
    """Un masso solo: blocco spaccato da pochi piani, spigoli mangiati dal tempo, gradini di strato, scaglie saltate. Restituisce punti e facce fitti (asse y in alto)."""
    q = np.random.default_rng(seme); V, F = sfera(liv); F3 = np.array(forma, float); N = [q.normal(size=3)*A3(1, .7, 1) for _ in range(piani)]+[A3(*d)+q.normal(0, .20, 3) for d in ((1, .15, 0), (-1, .2, .1), (0, 1, .1), (.1, .2, 1), (0, .2, -1))]; N = np.array([unit(n) for n in N]); D = q.uniform(.62, .98, len(N)); D[-5:] = q.uniform(.82, 1., 5)
    c = np.clip(V@N.T, 1e-3, None)/D; t = (c**duro).sum(1)**(-1/duro)                                   # intersezione morbida dei piani
    P = V*t[:, None]*F3; g = (np.abs(F3).prod())**(1/3); n1 = onde3(P/g, 1.5, seme+1, 5, .55); n2 = onde3(P/g, 5., seme+2, 3); y = P[:, 1]/g+.25*n1; st = np.abs((y*3.1+q.random()) % 1-.5)*2
    P = P*(1+ruga*n1+ruga*.35*n2-strati*liscio(.55, .95, st)*(.4+.6*liscio(-.2, .2, onde3(P/g, 1.1, seme+5, 2))))[:, None]
    if gonna:                                                                          # sotto la pancia il masso scende dritto e si allarga: sul pendio non mostra mai il vuoto
        az = np.arctan2(P[:, 2], P[:, 0]); k = ((az+np.pi)/(2*np.pi)*40).astype(int) % 40; rr = np.hypot(P[:, 0], P[:, 2]); M = np.array([rr[k == i].max() if (k == i).any() else 0 for i in range(40)]); M = (np.roll(M, 1)+2*M+np.roll(M, -1))/4
        u = (az+np.pi)/(2*np.pi)*40-.5; i0 = np.floor(u).astype(int); f = u-i0; R = M[i0 % 40]*(1-f)+M[(i0+1) % 40]*f; giu_ = liscio(.30, -.05, P[:, 1]/F3[1]); nr = rr*(1-giu_)+np.maximum(rr, R*(.97+.05*n2))*giu_; P[:, [0, 2]] *= (nr/np.maximum(rr, 1e-4))[:, None]; sotto = P[:, 1] < 0; P[sotto, 1] = P[sotto, 1]*1.5
    P[:, 1] = np.maximum(P[:, 1], giu*F3[1]); return P, F

def pietre_blender(nome, pezzi, quanti, ao_dist=1., minimo=.15, suolo=True, scuri=None):
    """Unisce i massi, calcola l'ombra sul modello fitto, poi riduce ai triangoli chiesti tenendo le normali del fitto."""
    import bpy, bmesh
    from mathutils.bvhtree import BVHTree
    PP, FF, n = [], [], 0
    for P, F in pezzi: PP.append(P); FF.append(F+n); n += len(P)
    P = np.vstack(PP); F = np.vstack(FF); m = Maglia(1); m.grezzo(P, np.zeros((len(P), 2)), F, 'roccia', 1.); alto = in_blender(m, nome+'_fitto', ao_dist=ao_dist, campioni=24, minimo=minimo, suolo=suolo, piega=180); me = alto.data
    c = np.empty(len(P)*4, 'f4'); me.color_attributes['_dati'].data.foreach_get('color', c); occ = c.reshape(-1, 4)[:, 0]; nv = np.array([v.normal for v in me.vertices]); co = np.array([v.co for v in me.vertices]); T = cKDTree(co); fuori = []
    for suf, quota in quanti:
        ob = alto.copy(); ob.data = me.copy(); ob.name = ob.data.name = nome+suf; bpy.context.scene.collection.objects.link(ob); tot = len(F); md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = min(1, quota/tot); dg = bpy.context.evaluated_depsgraph_get(); nu = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); ob.modifiers.clear(); ob.data = nu; nu.name = nome+suf
        X = np.array([v.co for v in nu.vertices]); d, i = T.query(X, k=20); w = 1/(d+.05); w /= w.sum(1)[:, None]; N = (nv[i]*w[..., None]).sum(1); N /= np.linalg.norm(N, axis=1)[:, None]+1e-9; o = (occ[i]*w).sum(1)
        if scuri is not None: o = o*scuri(np.stack([X[:, 0], X[:, 2], -X[:, 1]], -1))
        a = nu.color_attributes.get('_dati') or nu.color_attributes.new('_dati', 'FLOAT_COLOR', 'POINT'); k = len(X); a.data.foreach_set('color', np.stack([o, np.full(k, 1.), np.full(k, 1/255 if nome == 'sassolino' else 0.), np.full(k, S['roccia']/255)], -1).astype('f4').ravel())
        nu.polygons.foreach_set('use_smooth', np.ones(len(nu.polygons), bool)); fn = np.array([p.normal for p in nu.polygons]); lp = np.empty(len(nu.loops), 'i4'); nu.loops.foreach_get('vertex_index', lp); pl = np.repeat(np.arange(len(nu.polygons)), [p.loop_total for p in nu.polygons]); nu.normals_split_custom_set_from_vertices(N.tolist()); print(ob.name, 'triangoli', len(nu.polygons), flush=True); fuori.append(ob)
    bpy.data.objects.remove(alto); return fuori

def sposta(pf, c=(0, 0, 0), giro=0., pend=(0., 0.)):
    """Gira attorno alla verticale, inclina (gradi in x e z), sposta."""
    P, F = pf; a, bx, bz = np.radians([giro, *pend]); Ry = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]]); Rx = np.array([[1, 0, 0], [0, np.cos(bx), -np.sin(bx)], [0, np.sin(bx), np.cos(bx)]]); Rz = np.array([[np.cos(bz), -np.sin(bz), 0], [np.sin(bz), np.cos(bz), 0], [0, 0, 1]]); return P@(Rz@Rx@Ry).T+A3(*c), F

def rocce():
    """Tre caratteri: masso largo con una scaglia caduta, dente inclinato e spaccato, dorso basso a gradini."""
    a = [sasso_vero(11, (1.08, .92, .90), 8, gonna=True), sposta(sasso_vero(12, (.46, .40, .40), 7, liv=4), (.86, -.16, .46), 40, (8, -14))]
    b = [sposta(sasso_vero(31, (.70, 1.35, .62), 7, giu=-.60, gonna=True), (-.14, 0, -.05), 20, (4, 9)), sposta(sasso_vero(34, (.50, .82, .50), 7, giu=-.5, liv=4), (.52, -.05, .22), 70, (-6, -16)), sposta(sasso_vero(33, (.34, .28, .36), 6, liv=4), (-.60, -.16, .56), 10)]
    c = [sasso_vero(51, (1.04, .50, .90), 7, strati=.10, giu=-1.4, gonna=True), sposta(sasso_vero(52, (.72, .36, .62), 7, strati=.09, liv=4), (-.30, .32, -.20), 30, (4, 5)), sposta(sasso_vero(53, (.40, .26, .34), 6, liv=4), (.80, -.14, .52), 60, (0, -10))]
    return sum([pietre_blender('roccia_'+n, p, (('', 760), ('_l1', 150))) for n, p in (('a', a), ('b', b), ('c', c))], [])+pietre_blender('sassolino', [sasso_vero(71, (1.0, .72, .85), 6, liv=3)], (('', 36),))

def ciuffo():
    """Erba alta a ciuffi: lame sottili e curve, verdi alla base e secche in punta."""
    m = Maglia(77); r = np.random.default_rng(77)
    for i in range(34):
        a = i*2.4+r.uniform(-.5, .5); d = r.uniform(.01, .20)**1.1; h = r.uniform(.16, .50)*(1.1-1.2*d); w = r.uniform(.0032, .0056); b = A3(np.cos(a)*d, -.03, np.sin(a)*d); a2 = a+r.normal(0, .6); u = A3(np.cos(a2), 0, np.sin(a2)); l = A3(-u[2], 0, u[0]); pg = r.uniform(.10, .30)+d*.6; l = l*np.cos(q := r.uniform(-.8, .8))+u*np.sin(q)
        P = np.array([[b-l*w, b+l*w], [b+u*pg*.30+A3(0, h*.62, 0)-l*w*.75, b+u*pg*.30+A3(0, h*.62, 0)+l*w*.75], [b+u*pg+A3(0, h, 0), b+u*pg+A3(0, h*.985, 0)+l*.001]]); sec = r.uniform(-.12, .16); t = np.clip(np.array([[.05, .05], [.38, .38], [.74, .74]])+sec, 0, 1)
        m.rete(P, np.array([[[0, 1], [.1, 1]], [[0, .5], [.1, .5]], [[0, 0], [.1, 0]]]), 'erba', t, np.array([[0, 0], [.14, .14], [.40, .40]]), gira=bool(i % 2))
    return [in_blender(m, 'ciuffo', ao=False)]

def canna():
    """Canne di riva: fusti dritti con foglie lunghe che ricadono e qualche pannocchia bruna."""
    m = Maglia(78); r = np.random.default_rng(78)
    for i in range(9):
        a = i*2.4; d = r.uniform(.02, .24); h = r.uniform(.95, 1.75); b = A3(np.cos(a)*d, -.08, np.sin(a)*d); u = A3(np.cos(a), 0, np.sin(a)); pd = u*r.uniform(.03, .16); l = A3(-np.sin(a+.6), 0, np.cos(a+.6))*.012
        F = lambda t: b+A3(0, h*t, 0)+pd*t*t; tz = np.linspace(0, 2*np.pi, 4)[:-1]; sp = i % 3 == 0; ts = (0, .5, .98 if sp else 1.)          # fusto vero, tondo: si vede da ogni lato
        m.spazza([F(t) for t in ts], np.stack([.0155*np.cos(tz), .0155*np.sin(tz)], -1), 'erba', scala=[1, .85, .7 if sp else .15], tinta=.40, uvs=(.5, .5), tappi=False, vento=np.repeat(np.array([0, .10, .34])[:, None], 4, 1))
        for k in range(4):                                                                    # foglie a nastro
            t = r.uniform(.15, .75); g = r.uniform(0, 6.283); w = A3(np.cos(g), 0, np.sin(g)); q = A3(-np.sin(g), 0, np.cos(g))*.017; L = r.uniform(.30, .62); p = F(t); V = [p, p+w*L*.45+A3(0, L*.55, 0), p+w*L+A3(0, L*.38, 0)]; tn = r.uniform(.25, .7)
            m.rete(np.array([[V[0]-q*.6, V[0]+q*.6], [V[1]-q, V[1]+q], [V[2]-q*.05, V[2]+q*.05]]), np.array([[[0, 1], [.1, 1]], [[0, .5], [.1, .5]], [[0, 0], [.1, 0]]]), 'erba', np.array([[tn, tn], [tn+.1, tn+.1], [min(1, tn+.3)]*2]), np.array([[.05+.2*t]*2, [.12+.22*t]*2, [.2+.24*t]*2]), gira=bool(k % 2))
        if sp: z = np.linspace(0, 2*np.pi, 6)[:-1]; m.spazza([F(.95), F(.97), F(1.03), F(1.05)], np.stack([.015*np.cos(z), .015*np.sin(z)], -1), 'corteccia', scala=[.4, 1, 1, .3], tinta=.7, uvs=(.5, .5), vento=.34)  # la pannocchia si muove con la cima del fusto
    return [in_blender(m, 'canna', ao=False)]

def tronco_caduto():
    """Vecchio tronco sradicato: radici a ventaglio, moncone spezzato."""
    m = Maglia(90); r = np.random.default_rng(90); c = np.linspace(0, 2*np.pi, 13)[:-1]; giro = lambda R: np.stack([R*np.cos(c)*(1+.08*np.cos(3*c)), R*np.sin(c)*(1+.08*np.cos(3*c))], -1)
    m.spazza([(-2.9, .40, .25), (-1.8, .44, .1), (-.4, .50, 0), (.8, .58, -.05), (1.6, .68, 0), (1.95, .72, .02)], giro(.50), 'corteccia', tinta=.5, uvs=(.33, .33), scala=[.72, .80, .88, 1.0, 1.25, 1.6])
    for i in range(11):
        a = i/11*6.283+r.uniform(-.2, .2); l = r.uniform(.5, 1.1); d = A3(.35, np.sin(a), np.cos(a)); p = A3(1.8, .72, 0)+A3(0, np.sin(a), np.cos(a))*.45; q = p+d*l*.5+r.normal(0, .08, 3); e = p+d*l+A3(.25, -.25, 0)+r.normal(0, .15, 3); e[1] = max(e[1], .02); q[1] = max(q[1], .05)
        m.spazza([p, q, e], [(.16, 0), (.05, .14), (-.13, .09), (-.13, -.09), (.05, -.14)], 'corteccia', tinta=.42, uvs=(.4, .5), scala=[1.3, .75, .30])
    m.spazza([(-1.0, .85, 0), (-1.25, 1.35, .15), (-1.6, 1.75, .2)], [(.13, 0), (.04, .12), (-.10, .08), (-.10, -.08), (.04, -.12)], 'corteccia', tinta=.48, uvs=(.4, .5), scala=[1, .7, .4])
    return [in_blender(m, 'tronco_caduto', ao_dist=1.2, campioni=24)]

def memoria(nome, fai):
    """Le rocce scolpite costano minuti e cambiano di rado: con RIUSA=1 si riprendono dall'ultima cottura, se la ricetta non è cambiata."""
    import bpy, hashlib, inspect
    cart = os.environ.get('CUCINA'); chiave = hashlib.md5(''.join(inspect.getsource(o) for k, o in sorted(globals().items()) if k in ('spacca', 'pinnacolo_vicino', 'aggancia', 'pinnacolo', 'chiome_pinnacolo', 'pinnacoli', 'sfera', 'onde3', 'sasso_vero', 'pietre_blender', 'tana', 'rocce')).encode()).hexdigest()[:10] if cart else ''
    f = f'{cart}/{nome}_{chiave}.blend'
    if cart and os.path.exists(f):
        with bpy.data.libraries.load(f) as (da, a): a.objects = list(da.objects)
        for o in a.objects: bpy.context.scene.collection.objects.link(o)
        return list(a.objects)
    o = fai()
    if cart: bpy.data.libraries.write(f, set(o))
    return o

def tana():
    """Tana dei lupi: uno sperone di roccia con due lastroni che si reggono e una bocca nera. Fronte +Z, larga circa 13 m, alta 6."""
    M = lambda seme, forma, c, giro=0, pend=(0, 0), **k: sposta(sasso_vero(seme, forma, **{**dict(piani=8, giu=-.7), **k}), c, giro, pend)
    p = [M(201, (2.0, 3.0, 2.4), (-3.45, 1.1, -.4), 15, (0, -11)), M(202, (1.9, 2.7, 2.3), (3.25, .9, -.3), 200, (0, 12)),                   # stipiti inclinati uno verso l'altro
         M(203, (4.0, 1.10, 2.7), (.05, 4.15, -.4), 8, (7, -4), giu=-1.), M(204, (2.9, 1.2, 2.1), (-1.2, 5.25, -1.7), 60, (3, 7), giu=-1.),     # architrave e lastrone sopra
         M(205, (3.6, 3.6, 2.6), (.2, 1.4, -4.4), 100), M(206, (2.4, 2.1, 2.2), (-5.4, .5, -1.6), 40, (0, 10)), M(207, (2.3, 2.5, 2.1), (5.3, .4, -2.0), 130, (0, -9)),
         M(208, (1.5, 1.2, 1.4), (-6.9, .1, .7), 80), M(209, (1.35, .95, 1.2), (5.9, .1, 1.0), 10, (6, 0)), M(210, (.9, .75, .85), (3.5, .05, 2.5), 50), M(211, (.75, .5, .7), (-3.9, .05, 2.6), 30), M(212, (.45, .36, .5), (-2.2, .02, 3.1), 70, liv=4), M(213, (1.6, 1.9, 1.5), (2.3, 4.3, -3.0), 25, (0, 12), giu=-1.)]
    p += [M(221, (2.4, 1.9, 2.1), (-3.6, 3.7, -5.6), 20, (6, -14)), M(222, (2.1, 2.3, 1.9), (3.9, 3.5, -6.2), 75, (-4, 12)), M(223, (2.8, 1.5, 2.3), (.4, 4.7, -7.6), 140, (8, 0)), M(224, (1.7, 1.6, 1.8), (-7.6, 1.9, -5.8), 210, (0, 14)), M(225, (2.1, 1.9, 1.9), (7.6, .25, -5.4), 300, (4, -10), giu=-1.)]   # spuntoni che rompono il dosso
    p.append(M(230, (3.0, 2.8, .7), (0, 1.3, -2.0), liv=4))                                              # fondo nero
    buio = lambda P: 1-.985*liscio(2.9, 2.1, np.abs(P[:, 0]+.05)+.20*np.maximum(0, P[:, 1]-1.2))*liscio(3.9, 3.0, P[:, 1])*liscio(1.5, .2, P[:, 2])       # la bocca si perde nel nero
    f = pietre_blender('tana', p, (('', 6000), ('_l1', 1500)), ao_dist=4., minimo=.10, scuri=buio); return f

def ossa():
    """Resti davanti alla tana: gabbia toracica di cervo, teschio con corna, ossa lunghe sparse."""
    m = Maglia(97); r = np.random.default_rng(8); t = lambda q, n=5: np.stack([q*np.cos(np.linspace(0, 2*np.pi, n+1)[:-1]), q*np.sin(np.linspace(0, 2*np.pi, n+1)[:-1])], -1); osso = dict(tinta=1., uvs=(.5, .5))
    via = [(-.75, .16, 0), (-.35, .27, .03), (.1, .31, 0), (.5, .25, -.05), (.95, .10, -.02)]; m.spazza(via, t(.045, 6), 'sasso', scala=[.7, 1, 1.05, 1, .6], **osso)     # spina e costole
    for i in range(7):
        x = -.45+i*.15; h = .30-.012*(i-3)**2
        for s in (-1, 1):
            if (i, s) in ((5, 1), (2, -1)): continue
            l = r.uniform(.8, 1.05); m.spazza([(x, h, s*.03), (x+.03, h+.10*l, s*.20), (x+.05, h-.02, s*.36*l), (x+.05, h-.22, s*.38*l), (x+.03, .0, s*.27*l)], t(.020, 4), 'sasso', scala=[1, 1, .95, .8, .5], **osso)
    c = A3(-1.25, .13, .45)                                                                          # teschio e corna
    m.spazza([c+A3(.22, .02, -.02), c+A3(.10, .05, 0), c+A3(-.06, .02, .02), c+A3(-.26, -.05, .05), c+A3(-.36, -.07, .06)], t(.10, 7), 'sasso', scala=[.35, 1.05, .95, .55, .3], **osso)
    for s in (-1, 1): m.spazza([c+A3(.12, .10, s*.05), c+A3(.26, .30, s*.20), c+A3(.24, .52, s*.34), c+A3(.10, .70, s*.36)], t(.022, 4), 'sasso', scala=[1.2, 1, .8, .2], **osso); m.spazza([c+A3(.25, .32, s*.21), c+A3(.08, .44, s*.22)], t(.015, 4), 'sasso', scala=[1, .2], **osso)
    for x, z, a, l in ((.7, .8, .5, .30), (1.3, -.5, 1.9, .26), (-.2, 1.1, 2.7, .34), (-1.7, -.4, .9, .24), (.3, -.9, .2, .28), (1.7, .5, 2.2, .20)):
        d = A3(np.cos(a), 0, np.sin(a))*l; c = A3(x, .045, z); m.spazza([c-d, c-d*.82, c-d*.55, c+d*.55, c+d*.82, c+d], t(.030, 5), 'sasso', scala=[1.1, 1.7, .8, .8, 1.6, 1.0], **osso)
    return [in_blender(m, 'ossa', ao_dist=.5, campioni=24, minimo=.35)]

TUTTI = dict(ciuffo=ciuffo, canna=canna, tronco_caduto=tronco_caduto, tana=tana, ossa=ossa, albero_secco=albero_secco, gigante=gigante, medio_a=medio_a, medio_b=medio_b, cespuglio=cespuglio, felce=felce, rocce=rocce, pinnacoli=pinnacoli)
if __name__ == '__main__':
    pulisci(); f = []
    for n in (sys.argv[2:] or TUTTI): f += memoria(n, TUTTI[n]) if n in ('tana', 'rocce', 'pinnacoli') else TUTTI[n]()
    esporta(f, sys.argv[1])
