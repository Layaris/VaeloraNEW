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

def tubi(m, P, G, r0, fine, esp=2.35, taglio=.035, lati=(12, 8, 6, 4), radici=True):
    n = len(P); R = np.zeros(n); figli = [[] for _ in range(n)]
    for i in range(1, n): figli[G[i]].append(i)
    for i in range(n-1, -1, -1): R[i] = (sum(R[c]**esp for c in figli[i]))**(1/esp) if figli[i] else fine
    R *= r0/R[0]*1.; R = np.maximum(R, fine*.8)
    pila = [(0, None)]
    while pila:
        i, padre = pila.pop(); cat = [padre, i] if padre is not None else [i]
        while figli[i]:
            c = sorted(figli[i], key=lambda k: -R[k]); pila += [(k, i) for k in c[1:]]; i = c[0]; cat.append(i)
        rr = R[cat].copy()
        if padre is not None: rr[0] = min(rr[0], rr[1]*1.35)
        if rr.max() < taglio: continue
        k = max(2, int((rr >= taglio).sum())); V = P[cat[:k]]; rr = rr[:k]
        if k > 3 and rr.max() < .25: s = np.unique(np.r_[np.arange(0, k, 2), k-1]); V, rr = V[s], rr[s]; k = len(V)
        l = lati[0] if rr.max() > .35 else lati[1] if rr.max() > .15 else lati[2] if rr.max() > .07 else lati[3]
        a = np.linspace(0, 2*np.pi, l+1)[:-1]; giri = max(1, round(rr.max()*4))
        D = np.gradient(V, axis=0); D /= np.linalg.norm(D, axis=1)[:, None]+1e-9; x = unit(np.cross(D[0], A3(.3, .2, 1) if abs(D[0][2]) < .9 else A3(1, 0, 0))); Pp = []; lu = np.r_[0, np.cumsum(np.linalg.norm(np.diff(V, axis=0), axis=1))]
        aa = np.r_[a, 2*np.pi]
        for j in range(k):
            x = unit(x-D[j]*(x@D[j])); y = np.cross(D[j], x); q = rr[j]*np.ones(l+1)
            if radici and padre is None: q = q*(1+.75*np.exp(-lu[j]/.55)*(.55+.45*np.cos(aa*5+.6))+.13*np.sin(aa*3+lu[j]*.7)*np.exp(-lu[j]/7)+.06*np.sin(aa*7+lu[j]))
            Pp.append(V[j]+np.outer(np.cos(aa)*q, x)+np.outer(np.sin(aa)*q, y))
        w = np.clip(.10-rr, 0, .10)*1.2; m.rete(np.array(Pp), np.stack(np.broadcast_arrays(aa/(2*np.pi)*giri, -lu[:, None]*.33), -1), 'corteccia', .5, np.repeat(w[:, None], l+1, 1))
    return R

def carte(P, dirz, dim, r, nuv, celle=(0, 1), tinta=0., piatte=0., scuro=None):
    """Schede quadrate: posizione, direzione verso fuori. Le normali seguono una sfera attorno alla nuvola più vicina."""
    n = len(P); v = np.zeros((n, 4, 3)); uv = np.zeros((n, 4, 2)); nn = np.zeros((n, 4, 3)); C = np.array([q[:3] for q in nuv]); RR = np.array([q[3:] for q in nuv]); tutto = C.mean(0)
    for i in range(n):
        d = unit(dirz[i]+r.normal(0, .55, 3)); 
        if piatte: d = unit(d*(1-piatte)+A3(0, 1, 0)*piatte)
        a = unit(np.cross(d, r.normal(size=3))); b = np.cross(d, a); s = dim*r.uniform(.72, 1.28)/2
        q = np.array([P[i]-a*s-b*s, P[i]+a*s-b*s, P[i]+a*s+b*s, P[i]-a*s+b*s]); v[i] = q
        k = np.argmin((((P[i]-C)/RR)**2).sum(1)); nv = (q-C[k])/RR[k]; nv = nv/np.maximum(np.linalg.norm(nv, axis=1)[:, None], .3)*.62+unit(P[i]-tutto)*.28+A3(0, .22, 0); nn[i] = nv/np.linalg.norm(nv, axis=1)[:, None]
        c = celle[r.integers(len(celle))]; x, y = c % 2, c//2; uv[i] = np.array([[x, y+1], [x+1, y+1], [x+1, y], [x, y]])*.5+np.array([[.004, -.004], [-.004, -.004], [-.004, .004], [.004, .004]])
    return v, uv, nn

def foglie_blender(nome, v, uv, nn, occ, tinta, vento):
    """Mesh di sole schede con normali scritte da noi."""
    import bpy
    n = len(v); P = v.reshape(-1, 3); Pb = np.stack([P[:, 0], -P[:, 2], P[:, 1]], -1); N = nn.reshape(-1, 3); Nb = np.stack([N[:, 0], -N[:, 2], N[:, 1]], -1)
    me = bpy.data.meshes.new(nome); me.from_pydata(Pb.tolist(), [], np.arange(n*4).reshape(-1, 4).tolist()); u = me.uv_layers.new(name='UVMap'); t = uv.reshape(-1, 2).copy(); t[:, 1] = 1-t[:, 1]; u.data.foreach_set('uv', t.astype('f4').ravel())
    me.polygons.foreach_set('use_smooth', np.ones(n, bool)); me.normals_split_custom_set_from_vertices(Nb.tolist())
    c = me.color_attributes.new('_dati', 'FLOAT_COLOR', 'POINT'); r4 = lambda x: np.repeat(np.asarray(x, float), 4); c.data.foreach_set('color', np.stack([r4(occ), r4(tinta), r4(vento), np.zeros(n*4)], -1).astype('f4').ravel())
    ob = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(ob); print(nome, 'schede', n, flush=True); return ob

def apri(N, seme, k=3):
    r = np.random.default_rng(seme); M = []
    for x, y, z, a, b, c in N:
        for _ in range(k): d = r.normal(size=3); d /= np.linalg.norm(d); q = r.uniform(.48, .66); M.append((x+d[0]*a*.7, y+d[1]*b*.75, z+d[2]*c*.7, a*q, b*q, c*q))
    return M

def albero(nome, nuvole, tronco, seme, r0, dim, quante, punti=1400, passo=.38, fine=.016, l1=.27, celle=(0, 1), taglio=.035, piatte=0., tinta=.5, interno=.42, scarto=.22):
    r = np.random.default_rng(seme); P, G = cresci(nuvole, tronco, r, punti, passo); fatti = []
    for liv, (q, k) in enumerate(((quante, 1.), (int(quante*l1), 1.75), (560, 2.45) if nome == 'albero_gigante' else (80, 1.95), (30, 3.0))):
        if liv == 3 and nome == 'albero_gigante': break
        m = Maglia(seme); R = tubi(m, P, G, r0, fine, taglio=taglio*(1, 2.2, 2.9, 7.)[liv], lati=((14, 9, 6, 4), (7, 5, 4, 3), (7, 4, 3, 3) if nome == 'albero_gigante' else (4, 3, 3, 3), (3, 3, 3, 3))[liv]); suf = ('', '_l1', '_l2', '_l3')[liv]
        fatti.append(in_blender(m, nome+'_legno'+suf, ao_dist=1.5, campioni=24, minimo=.3))
        punte = np.where((np.bincount(G[1:], minlength=len(P)) == 0) | (R < R[0]*.10))[0]; punte = punte[P[punte][:, 1] > tronco[-1][1]*.8]
        rr = np.random.default_rng(seme+7); s = rr.choice(punte, q); C = np.array([n[:3] for n in nuvole]); RR = np.array([n[3:] for n in nuvole]); Pc = P[s]+rr.normal(0, dim*.42, (q, 3))
        kk = np.array([np.argmin((((p-C)/RR)**2).sum(1)) for p in Pc]); d = (Pc-C[kk])/RR[kk]; prof = np.linalg.norm(d, axis=1)
        v, uv, nn = carte(Pc, d+A3(0, .25, 0), dim*k, rr, nuvole, celle, piatte=piatte)
        occ = np.clip(interno+.62*prof**1.4+.16*d[:, 1], .25, 1); fatti.append(foglie_blender(nome+'_foglie'+suf, v, uv, nn, occ, tinta+rr.uniform(-scarto, scarto, q)+.05*(d[:, 1]), .24+.16*np.clip(prof, 0, 1)))
    return fatti

def gigante():
    # nuvole prese dalla bozza (x lungo lo schermo, y altezza), con profondità inventata
    N = [(-5.0, 12.6, .6, 2.9, 1.7, 2.4), (-7.9, 9.3, 1.2, 2.0, 1.1, 1.8), (-2.9, 15.8, -1.0, 2.5, 1.6, 2.3), (.7, 18.0, .4, 2.5, 1.7, 2.3), (3.7, 14.9, 1.0, 2.3, 1.5, 2.1), (6.3, 11.0, -.4, 2.4, 1.2, 2.0), (8.4, 8.6, .8, 1.7, .8, 1.5), (3.1, 11.0, 2.6, 1.6, .9, 1.5), (-1.6, 12.4, -2.8, 2.0, 1.3, 1.9), (-5.9, 7.3, -1.8, 1.6, .8, 1.4), (.2, 13.9, 3.0, 1.7, 1.1, 1.6), (5.6, 7.6, -2.8, 1.4, .7, 1.4), (-9.6, 11.6, -.6, 1.4, .9, 1.4), (2.6, 17.0, -2.2, 1.7, 1.1, 1.6)]
    # ogni nuvola si apre in ciuffi piu piccoli: tra uno e l'altro si vedono cielo e rami
    r = np.random.default_rng(5); M = []
    for x, y, z, a, b, c in N:
        for k in range(4 if a > 1.9 else 3): d = r.normal(size=3); d /= np.linalg.norm(d); d[1] *= .7; q = r.uniform(.48, .68); M.append((x+d[0]*a*1.0, y+d[1]*b*.85, z+d[2]*c*1.0, a*q, b*q*.78, c*q))
    # rametti che escono dal bordo della chioma
    for k in range(20): x, y, z, a, b, c = N[k % len(N)]; g = r.uniform(0, 6.283); q = r.uniform(1.25, 1.55); M.append((x+np.cos(g)*a*q, y+r.uniform(-.5, .25)*b, z+np.sin(g)*c*q, .55, .28, .55))
    N = M
    T = [(0, -.3, 0), (.05, .8, 0), (-.25, 2.2, .05), (-.05, 3.6, 0), (.35, 4.9, -.05), (.55, 5.8, 0)]
    return albero('albero_gigante', N, T, 11, .80, 1.02, 6600, 3000, .40, .02, l1=.25, taglio=.028, interno=.34, scarto=.10)
def medio_a(): return albero('albero_a', apri([(0, 7.6, 0, 1.9, 1.5, 1.9), (-1.7, 5.9, .4, 1.6, 1.1, 1.5), (1.8, 6.2, -.3, 1.7, 1.2, 1.6), (.3, 9.3, -.2, 1.3, 1.1, 1.3), (.1, 5.6, 1.6, 1.5, 1.0, 1.4), (-.2, 5.4, -1.7, 1.5, 1.0, 1.4)], 3), [(0, -.2, 0), (.1, 1.4, 0), (-.05, 2.8, .1), (.1, 3.8, 0)], 21, .25, 1.0, 980, 620, .36, .014, l1=.30, interno=.36)
def medio_b(): return albero('albero_b', apri([(-.8, 6.0, 0, 2.1, 1.3, 1.9), (1.7, 7.2, .4, 1.8, 1.2, 1.7), (.4, 8.7, -.4, 1.6, 1.2, 1.5), (2.5, 5.2, -.8, 1.4, .8, 1.3), (-2.4, 4.9, .7, 1.3, .8, 1.2), (-.3, 10.4, .1, 1.1, 1.0, 1.1)], 4), [(0, -.2, 0), (-.15, 1.2, .05), (.15, 2.5, 0), (.05, 3.4, -.1)], 33, .28, 1.02, 980, 620, .36, .014, l1=.30, interno=.36)
def pino():
    N = [(.5, 7.6, 0, 1.7, .42, 1.6), (-1.5, 6.5, .3, 1.6, .38, 1.4), (1.9, 5.6, -.4, 1.6, .36, 1.4), (-.4, 8.9, .1, 1.1, .4, 1.1), (-.9, 4.9, -1.2, 1.3, .32, 1.2)]
    return albero('pino', N, [(0, -.6, 0), (.35, 1.4, 0), (.05, 3.0, .15), (.35, 4.6, 0), (.1, 5.8, 0)], 45, .24, 1.7, 230, 260, .36, .016, l1=.35, celle=(2,), piatte=.55, tinta=.45, interno=.55)
def cespuglio():
    import bpy
    fatti = []
    for k, (q, s) in enumerate(((95, .62), (26, 1.05))):
        r = np.random.default_rng(9+k); N = [(0, .30, 0, .75, .55, .65), (.55, .25, .2, .5, .40, .5), (-.5, .22, -.1, .5, .42, .5)]; C = np.array(N); i = r.integers(0, 3, q); d = r.normal(size=(q, 3)); d[:, 1] = np.abs(d[:, 1]); d /= np.linalg.norm(d, axis=1)[:, None]; P = C[i, :3]+d*C[i, 3:]*r.uniform(.6, 1, (q, 1))
        v, uv, nn = carte(P, d, s, r, N, (3,)); fatti.append(foglie_blender('cespuglio_foglie'+('_l1' if k else ''), v, uv, nn, np.clip(.35+.8*P[:, 1], .3, 1), .5+r.uniform(-.12, .12, q), np.clip(.10+.2*P[:, 1], 0, .4)))
    return fatti

def pinnacolo(nome, seme, H, R, sat, n=88, k=56):
    """Massiccio: una guglia grande e guglie minori addossate, pareti ripide con striature verticali, cenge e cima tonda."""
    m = Maglia(seme); r = np.random.default_rng(seme); appoggi = []; cime = []
    def guglia(cx, cz, h, ra, sd, nn, kk, pende):
        a = np.linspace(0, 1, nn+1); v = np.linspace(0, 1, kk+1); A, V_ = np.meshgrid(a, v); u = A % 1; w = (V_*.999)*.5
        g = .60+.40*(1-V_)**1.5; g = g*np.clip(1-V_**4.2, 0, 1)**.55+.24*(1-V_)**5                                            # spalle larghe e base che si allarga
        col = fbm(u, w, 4, 2, 4, sd, .5); fes = fbm(u, w, 7, 3, 5, sd+3, .55, True); stri = fbm(u, w, 30, 5, 3, sd+21, .6); q = V_*7+1.5*fbm(u, w, 3, 2, 3, sd+6); scal = (q % 1); ter = liscio(.0, .75, scal)-scal
        gr = fbm(u, w, 26, 22, 3, sd+9); rr = ra*g*(1+.34*col-.24*liscio(.45, .88, fes)+.06*stri-.17*ter+.06*gr); y = h*V_*(1+.10*fbm(u, w, 3, 2, 3, sd+31)*V_)
        X = cx+pende[0]*V_**1.4*h+rr*np.sin(2*np.pi*A); Z = cz+pende[1]*V_**1.4*h+rr*np.cos(2*np.pi*A); P = np.stack([X, y-3, Z], -1); P[:, -1] = P[:, 0]; cime.append(P[-1, 0])
        dx = np.gradient(P, axis=1); dy = np.gradient(P, axis=0); N = np.cross(dx, dy); N /= np.linalg.norm(N, axis=-1, keepdims=True)+1e-9; ny = N[..., 1]
        verde = np.clip(.16+.95*liscio(.16, .50, ny)+.34*fbm(u, w, 7, 6, 4, sd+12)+.35*(1-V_)**3-.15*liscio(.5, .8, fes), 0, 1)
        m.rete(P, np.stack([A*max(2, round(2*np.pi*ra*.7/18)), 8-y/24], -1), 'roccia', verde)
        for i in range(1, kk-1):
            for j in range(nn):
              if P[i, j, 1] > 22: appoggi.append((*P[i, j], ny[i, j], V_[i, j]*h/H, float(V_[i, j] > .86)))
    guglia(0, 0, H, R, seme, n, k, (r.uniform(-.03, .03), r.uniform(-.03, .03)))
    for i in range(sat):
        a = i/sat*6.283+r.uniform(-.5, .5); d = R*r.uniform(.62, 1.05); h = H*r.uniform(.34, .80); guglia(d*np.cos(a), d*np.sin(a), h, R*r.uniform(.36, .56), seme*7+i, n//2, k//2+4, (r.uniform(-.05, .05), r.uniform(-.05, .05)))
    ob = in_blender(m, nome, ao_dist=H*.20, campioni=24, minimo=.22, piega=70); me = ob.data
    A_ = np.array(appoggi); r2 = np.random.default_rng(seme+1); pr = np.clip((A_[:, 3]-.18)/.35, 0, 1)*.9+A_[:, 5]*.8+.045; presi = []
    for i in r2.permutation(len(A_)):
        p = A_[i]
        if r2.random() > pr[i]: continue
        dmin = 1.9 if p[5] else 2.5
        if presi and np.min(np.linalg.norm(np.array(presi)[:, :3]-p[:3], axis=1)) < dmin: continue
        presi.append(p)
        if len(presi) >= 760: break
    return ob, np.array(presi)

def chiome_pinnacolo(nome, P, seme, k0=1.):
    """Alberi e pini aggrappati: poche schede grandi per pianta, una sola mesh."""
    r = np.random.default_rng(seme); V, U, N, O, T = [], [], [], [], []
    for p in P:
        pino_ = r.random() < .42; s = r.uniform(.34, .66)*(1.2 if p[5] else 1)*k0; c = p[:3]
        if pino_:
            h = 7.5*s; nuv = [(c[0], c[1]+h*.62, c[2], 2.4*s, 3.6*s, 2.4*s)]; Q = np.array([[c[0]+r.normal(0, .5)*s, c[1]+h*q, c[2]+r.normal(0, .5)*s] for q in (.18, .34, .50, .64, .78, .92)]); dim = 5.4*s; j_ = r.integers(2)
            for j, q in enumerate(Q[1::2] if j_ else Q[::2]): v, u, n = carte(q[None], np.array([[r.normal(), .2, r.normal()]]), dim*(1.05-.18*j), r, nuv, (2,), piatte=.35); V.append(v); U.append(u); N.append(n); O.append([.45+.16*j]); T.append([.42+r.uniform(-.1, .1)])
        else:
            h = 5.*s; k = 3; nuv = [(c[0], c[1]+h*.55, c[2], 3.0*s, 2.6*s, 3.0*s)]; d = r.normal(size=(k, 3)); d /= np.linalg.norm(d, axis=1)[:, None]; Q = np.array(nuv[0][:3])+d*np.array(nuv[0][3:])*.55
            v, u, n = carte(Q, d, 5.4*s, r, nuv, (0, 1, 3)); V.append(v); U.append(u); N.append(n); O.append(np.clip(.62+.38*d[:, 1], .28, 1)); T.append(.46+r.uniform(-.12, .12, k))
    return foglie_blender(nome, np.concatenate(V), np.concatenate(U), np.concatenate(N), np.concatenate(O), np.concatenate(T), np.zeros(sum(len(x) for x in V)))

def pinnacoli():
    o = []
    for n, s, H, R, sat in (('pinnacolo_a', 3, 100, 34, 5), ('pinnacolo_b', 8, 104, 38, 6), ('pinnacolo_c', 14, 72, 24, 4)):
        ob, P = pinnacolo(n, s, H, R, sat); o += [ob, chiome_pinnacolo(n+'_foglie', P, s), chiome_pinnacolo(n+'_foglie_l1', P[::3], s, 1.55)]
        ob, _ = pinnacolo(n, s, H, R, sat, 44, 30); ob.name = ob.data.name = n+'_l1'; o.append(ob)
        ob, _ = pinnacolo(n, s, H, R, sat, 26, 18); ob.name = ob.data.name = n+'_l2'; o.append(ob)
        ob, _ = pinnacolo(n, s, H, R, sat, 18, 11); ob.name = ob.data.name = n+'_l3'; o += [ob, chiome_pinnacolo(n+'_foglie_l2', P[::6], s, 2.05)]
    return o

def rocce():
    o = []
    for j in range(6):
        i = j % 3; n = ('roccia_a', 'roccia_b', 'roccia_c')[i]+('_l1' if j > 2 else '')
        m = Maglia(50+i); a = np.linspace(0, 1, 21 if j < 3 else 10); b = np.linspace(0, 1, 13 if j < 3 else 7); A, B = np.meshgrid(a, b); u = A % 1; w = B*.45+.05; r = 1+.42*fbm(u, w, 3, 3, 4, 60+i)+.10*fbm(u, w, 9, 9, 3, 70+i)
        # facce spaccate: si tagliano le punte con piani a caso
        T = np.pi*(B-.5); P = np.stack([r*np.cos(T)*np.sin(2*np.pi*A)*1.15, r*np.sin(T)*.85, r*np.cos(T)*np.cos(2*np.pi*A)], -1); q = np.random.default_rng(80+i)
        for _ in range(9): d = unit(q.normal(size=3)); s = q.uniform(.62, .86); e = np.clip(P@d-s, 0, None); P = P-e[..., None]*d*.9
        P[..., 1] += .35; P[:, -1] = P[:, 0]; m.rete(P, np.stack([A*2.2, -B*1.1], -1), 'roccia', np.clip(.40+.35*P[..., 1]/1.2, 0, 1)); o.append(in_blender(m, n, ao_dist=1.2, campioni=24, piega=32))
    return o

def tronco_caduto():
    """Vecchio tronco sradicato: radici a ventaglio, moncone spezzato."""
    m = Maglia(90); r = np.random.default_rng(90); c = np.linspace(0, 2*np.pi, 13)[:-1]; giro = lambda R: np.stack([R*np.cos(c)*(1+.08*np.cos(3*c)), R*np.sin(c)*(1+.08*np.cos(3*c))], -1)
    m.spazza([(-2.9, .40, .25), (-1.8, .44, .1), (-.4, .50, 0), (.8, .58, -.05), (1.6, .68, 0), (1.95, .72, .02)], giro(.50), 'corteccia', tinta=.5, uvs=(.33, .33), scala=[.72, .80, .88, 1.0, 1.25, 1.6])
    for i in range(11):
        a = i/11*6.283+r.uniform(-.2, .2); l = r.uniform(.9, 1.7); d = A3(.35, np.sin(a), np.cos(a)); p = A3(1.8, .72, 0)+A3(0, np.sin(a), np.cos(a))*.45; q = p+d*l*.5+r.normal(0, .08, 3); e = p+d*l+A3(.25, -.25, 0)+r.normal(0, .15, 3); e[1] = max(e[1], .02); q[1] = max(q[1], .05)
        m.spazza([p, q, e], [(.16, 0), (.05, .14), (-.13, .09), (-.13, -.09), (.05, -.14)], 'corteccia', tinta=.42, uvs=(.4, .5), scala=[1.2, .6, .12])
    m.spazza([(-1.0, .85, 0), (-1.25, 1.35, .15), (-1.6, 1.75, .2)], [(.13, 0), (.04, .12), (-.10, .08), (-.10, -.08), (.04, -.12)], 'corteccia', tinta=.48, uvs=(.4, .5), scala=[1, .7, .4])
    return [in_blender(m, 'tronco_caduto', ao_dist=1.2, campioni=24)]

def tana():
    """Tana dei lupi: massi addossati con un'apertura buia, ossa davanti. Fronte +Z."""
    m = Maglia(95)
    def masso(x, y, z, s, seme, giro, sy=1.):
        a = np.linspace(0, 1, 19); b = np.linspace(0, 1, 11); A, B = np.meshgrid(a, b); u = A % 1; w = B*.45+.05; r = 1+.40*fbm(u, w, 3, 3, 4, seme)+.10*fbm(u, w, 9, 9, 3, seme+10); T = np.pi*(B-.5); P = np.stack([r*np.cos(T)*np.sin(2*np.pi*A), r*np.sin(T)*sy, r*np.cos(T)*np.cos(2*np.pi*A)], -1); q = np.random.default_rng(seme)
        for _ in range(9): d = unit(q.normal(size=3)); e = np.clip(P@d-q.uniform(.62, .86), 0, None); P = P-e[..., None]*d*.9
        P[:, -1] = P[:, 0]; m.spingi(x, y, z, giro, s); m.rete(P, np.stack([A*2.2*max(1, round(s*.7)), -B*1.1*s*.8], -1), 'roccia', np.clip(.22+.40*P[..., 1], 0, 1)); m.togli()
    for i, (x, y, z, s, g, sy) in enumerate(((-2.3, .7, .1, 1.75, 20, 1.0), (2.2, .8, 0, 1.8, 130, 1.05), (0, 2.45, -.5, 2.1, 60, .62), (-1.3, 1.0, -2.4, 2.0, 200, 1.1), (1.5, 1.0, -2.5, 2.0, 300, 1.0), (-4.2, .3, -1.0, 1.3, 90, .9), (4.2, .3, -1.2, 1.4, 10, .9), (3.4, .1, 1.5, .8, 45, .8), (-3.5, .1, 1.7, .7, 250, .8), (.4, 3.4, -1.6, 1.3, 15, .7))): masso(x, y, z, s, 120+i*3, g, sy)
    q = np.random.default_rng(4)
    for i in range(9):                                                                # ossa
        x, z, a = q.uniform(-1.6, 1.6), q.uniform(1.6, 3.6), q.uniform(0, 3.14); d = A3(np.cos(a), 0, np.sin(a))*q.uniform(.18, .32); c = A3(x, .06, z); m.spazza([c-d, c-d*.6, c+A3(0, .05, 0), c+d*.6, c+d], [(.035, 0), (0, .035), (-.035, 0), (0, -.035)], 'sasso', tinta=1., scala=[1.7, .8, .7, .8, 1.7], uvs=(.5, .5))
    return [in_blender(m, 'tana', ao_dist=3., campioni=32, piega=32, minimo=.10)]

TUTTI = dict(tronco_caduto=tronco_caduto, tana=tana, gigante=gigante, medio_a=medio_a, medio_b=medio_b, cespuglio=cespuglio, rocce=rocce, pinnacoli=pinnacoli)
if __name__ == '__main__':
    pulisci(); f = []
    for n in (sys.argv[2:] or TUTTI): f += TUTTI[n]()
    esporta(f, sys.argv[1])
