"""Fisionomia del Guerriero, misurata sulla tavola di Daniele nelle tre viste (volto di fronte, figura di tre quarti, profilo): la testa finita di corpo.py si piega finché i suoi punti cadono dove stanno nella tavola.
Si applica dopo la pittura (che resta nelle misure di prima e segue la carne) a pelle, collo e capelli insieme, così niente si stacca. Solo misure: la tavola non si copia mai nelle immagini."""
import math, functools
import numpy as np
from geo import liscia
from mathutils.bvhtree import BVHTree
from mathutils import Vector
liscio=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
OCCHIO=np.array([.0334784,-.12045743,1.74650759]); RAGGIO=.01676585
# mm. ('f',x,z): punto preso da davanti; ('s',D,z): preso di lato (D = quanto sta in avanti) -> dove va (x, D, z); None = resta
MIRE=[
 # linea di mezzo
 (('f',0,1800),(0,None,None)),(('f',0,1772),(0,155,1773)),(('f',0,1787),(0,149.5,1788)),(('f',0,1757),(0,158.5,1756)),(('f',0,1764),(0,157.5,1764)),(('f',0,1745),(0,154.5,1741)),(('f',0,1725),(0,162,1722)),(('f',0,1706),(0,171.5,1701)),(('f',0,1698),(0,164,1692)),(('f',0,1690),(0,151,1686.5)),
 (('f',0,1682),(0,153.5,1679)),(('f',7,1682),(7,153.5,1679.5)),(('f',15,1680),(15,148.5,1677)),(('f',0,1676.5),(0,None,1673.5)),(('f',0,1669),(0,150.5,1666)),(('f',0,1661),(0,141.5,1656.5)),(('f',0,1650),(0,143.5,1644)),
 # naso
 (('f',4,1725),(4.2,160,1722)),(('f',4,1742),(4.5,152.5,1740)),(('f',5,1707),(6.5,168,1702)),(('f',9,1725),(9.5,149,1722)),(('f',15,1725),(15.5,139,1722)),(('f',14,1703),(15.6,None,1698.5)),(('f',17,1703),(19,140,1699)),(('f',16,1712),(16.5,143,1708)),(('f',12,1745),(11,144,1743)),
 # arcata e fronte
 (('f',14,1758),(14,155.5,1755)),(('f',26,1759),(26,151,1757)),(('f',38,1760),(38,144.5,1762)),(('f',49,1761),(48.5,134.5,1764)),(('f',30,1775),(30,148,1776)),(('f',18,1768),(18,154,1768)),(('f',44,1772),(44,139.5,1773)),(('f',50,1785),(50,None,None)),
 # palpebre
 (('f',21.5,1743),(19.5,134.5,1741.5)),(('f',50,1747),(48,127.5,1747.0)),(('f',34,1751),(34,138.0,1748.5)),(('f',34,1741),(34,137,1743.0)),(('f',26,1749),(26,137,1745.8)),(('f',43,1750.5),(43,134.5,1748.9)),(('f',44,1741.5),(44,132.5,1743.3)),
 # guance
 (('f',16,1722),(16,139,1722)),(('f',24,1722),(24,136.5,1722)),(('f',34,1733),(34,133.5,1733)),(('f',32,1720),(32,134.5,1721)),(('f',40,1722),(40,131.5,1723)),(('f',48,1722),(48,126.5,1724)),(('f',56,1722),(56,117,1724)),
 (('f',24,1696),(25,137,1694)),(('f',32,1697),(33,131,1695)),(('f',40,1696),(40,125,1696)),(('f',48,1696),(48,114,1697)),
 (('f',24.5,1677),(25.5,136,1673)),(('f',34,1677),(34,126.5,1675)),(('f',42,1677),(44,112,1678)),(('f',16,1663),(16,138,1659)),(('f',26,1662),(27,128.5,1658)),(('f',34,1661),(36.5,113,1660)),
 (('f',12,1650),(12,139.5,1644)),(('f',20,1650),(22.5,131.5,1645)),
 # bordo della mandibola
 (('s',120,1640.5),(19.5,121,1634)),(('s',100,1642),(31,99,1642.5)),(('s',80,1648),(41.5,80,1653)),(('s',62,1657),(51,62,1665.5)),
 # lato: ramo, zigomo, tempia
 (('s',62,1675),(57.5,63,1681)),(('s',80,1675),(54,80,1677)),(('s',100,1675),(47,100,1675)),(('s',75,1690),(61.5,75,1692)),(('s',100,1690),(56.5,100,1690)),
 (('s',78,1708),(64,78,1710)),(('s',100,1712),(63,100,1714)),(('s',78,1728),(67,78,1730)),(('s',100,1730),(64.5,100,1731)),(('s',118,1745),(55.5,115,1747)),(('s',100,1750),(63,98,1752)),(('s',110,1770),(60,None,None)),(('s',80,1775),(None,None,None)),(('s',50,1790),(None,None,None)),
 # collo
 (('s',20,1655),(57,20,1655)),(('s',-10,1650),(None,None,None)),
]
FERMI=[(0,-30,1750),(0,-30,1700),(0,-20,1660),(0,60,1841),(40,60,1830),(40,-10,1800),(0,89,1622),(25,86,1622),(45,60,1622),(60,20,1625),(0,95,1634),(60,-10,1625)]
ORECCHIO=[(80,50,1750),(86,42,1742),(74,60,1750),(80,47,1728),(80,45,1712),(72,62,1702),(70,66,1745),(70,66,1722),(70,62,1700),(70,38,1725),(69,40,1740)]; SU_ORECCHIO=(-1.5,-10.0,15.0)
SU=2.7
def su_(z,D): return SU*liscio(1708,1696,z)*liscio(70,110,D)      # la lente: da due metri e mezzo quello che sporge sembra più basso, bocca e mento tornano su di altrettanto
@functools.lru_cache(None)
def _campo(chiave):
    v,f=_rete[chiave]; t=BVHTree.FromPolygons(v.tolist(),[list(q) for q in f]); A,B=[],[]
    for (k,a,z),d in MIRE:
        if k=='f': h=t.ray_cast(Vector((a/1e3,-.5,z/1e3)),Vector((0,1,0)))[0]
        else: h=t.ray_cast(Vector((.3,-a/1e3,z/1e3)),Vector((-1,0,0)))[0]
        if h is None: raise RuntimeError(f'punto fuori dal volto: {k} {a} {z}')
        s=np.array([h.x,-h.y,h.z])*1e3; g=np.array([s[i] if d[i] is None else d[i] for i in range(3)],float); g[2]+=su_(g[2],g[1]); A.append(s); B.append(g)
        if abs(s[0])>.5: A.append(s*[-1,1,1]); B.append(g*[-1,1,1])
    for q in FERMI:
        for l in ((1,-1) if q[0] else (1,)): A.append(np.array(q,float)*[l,1,1]); B.append(A[-1])
    for q in ORECCHIO:
        for l in (1,-1): s=np.array(q,float)*[l,1,1]; A.append(s); B.append(s+np.array(SU_ORECCHIO)*[l,1,1])
    A,B=np.array(A),np.array(B); n=len(A); K=np.linalg.norm(A[:,None]-A[None],axis=-1); K=K-np.eye(n)*LISCIA; P=np.c_[np.ones(n),A]; L=np.block([[K,P],[P.T,np.zeros((4,4))]]); w=np.linalg.solve(L,np.r_[B-A,np.zeros((4,3))])
    return A,w
_rete={}; LISCIA=1.2
def prepara(v,f): _rete['t']=(np.asarray(v,float),f); _campo.cache_clear()
def sposta(P):
    A,w=_campo('t'); Q=np.asarray(P,float)*[1e3,-1e3,1e3]; o=np.zeros_like(Q)
    for i in range(0,len(Q),4000): q=Q[i:i+4000]; K=np.linalg.norm(q[:,None]-A[None],axis=-1); o[i:i+4000]=K@w[:len(A)]+np.c_[np.ones(len(q)),q]@w[len(A):]
    f=liscio(1615,1640,Q[:,2])*liscio(1.0,.0,(Q[:,2]-1850)/60)*liscio(-45,-15,Q[:,1]); return o*f[:,None]*[1e-3,-1e-3,1e-3]
BORDO=[(45,1680),(62,1666.5),(80,1655),(99,1645),(121,1636.7),(140,1634.7)]      # filo della mandibola: quanto sta in avanti -> quota
def solco(Q):
    """sotto il filo della mandibola il collo rientra, sopra la carne sporge appena: il viso si stacca dal collo"""
    x,D,z=np.abs(Q[:,0])*1e3,-Q[:,1]*1e3,Q[:,2]*1e3; s=np.interp(D,*zip(*BORDO))-z; f=liscio(38,56,D)*liscio(128,108,D)*liscio(12,24,x)
    dx=f*(0.6*np.exp(-((s+6)/6)**2)-6.5*np.exp(-((s-11)/8)**2)); o=np.zeros_like(Q); o[:,0]=np.sign(Q[:,0])*dx/1e3; o[:,2]=f*2.5*np.exp(-((s-9)/8)**2)/1e3; return o
def stringi(Q):
    """Mandibola e mento erano più larghi della tavola: misurati di fronte alle stesse quote (270 punti contro 235 sotto il labbro, 223 contro 199, 182 contro 165, 144 contro 120 sul mento) e stretti di altrettanto. Solo davanti: il ramo sotto l'orecchio e la gola restano dove sono."""
    x,D,z=Q[:,0]*1e3,-Q[:,1]*1e3,Q[:,2]*1e3; s=np.interp(D,*zip(*BORDO))-z; k=np.interp(z,[1612,1630,1637,1644,1651,1657,1663,1669,1676,1690,1704,1718,1730],[0,.13,.155,.115,.130,.150,.115,.078,.072,.068,.046,.018,0])*np.maximum(liscio(52,80,D),.75*liscio(1668,1680,z)*liscio(40,66,D))*liscio(24,5,s); o=np.zeros_like(Q); o[:,0]=-x*k/1e3; o[:,2]=1.8*liscio(1650,1637,z)*liscio(90,120,D)*liscio(24,5,s)/1e3; return o
def deforma(P,w=None,nome=''):
    if nome.startswith('occhio'): return P
    P=np.asarray(P,float); Q=P+sposta(P); Q=Q+solco(Q); Q=Q+stringi(Q)
    if nome=='testa':
        # le pieghe secche che la rete aveva ai lati del mento e sulle guance
        x,D,z=np.abs(P[:,0])*1e3,-P[:,1]*1e3,P[:,2]*1e3; fa=[list(q) for q in _rete['t'][1]]
        m=liscio(20,27,x)*liscio(72,60,x)*liscio(1716,1700,z)*liscio(50,70,D)*(1-liscio(1688,1692,z)*liscio(24,20,x)); m=np.maximum(m,liscio(10,15,x)*liscio(1662,1656,z)*liscio(90,110,D)*.9); zb=np.interp(-Q[:,1]*1e3,*zip(*BORDO)); m=m*liscio(1,7,Q[:,2]*1e3-zb); Q=Q+(liscia(Q,fa,7,.5)-Q)*m[:,None]      # non sul filo: lì la pelle si cuce al collo
        # l'orecchio della tavola è largo quasi una volta e mezza il nostro (35 mm contro 25) e di profilo si vede intero: si allarga verso la nuca, il lobo si riempie, il bordo si stacca dalla testa
        x,D,z=Q[:,0]*1e3,-Q[:,1]*1e3,Q[:,2]*1e3; m=liscio(1.45,1.0,np.hypot((D-41)/15,(z-1737)/33))*liscio(56,62,np.abs(x)); lobo=np.exp(-((z-1714)/8)**2)*liscio(56,48,D)*m; Q=Q.copy(); Q[:,1]-=((D-55)*.34*m-4.5*lobo)/1e3; Q[:,0]+=np.sign(x)*3.0*m*liscio(50,30,D)/1e3
        for l in (1,-1): c=OCCHIO*[l,1,1]; d=Q-c; n=np.linalg.norm(d,axis=1); k=(n<RAGGIO+.0014)&(n>RAGGIO*.35)&(d[:,1]<RAGGIO*.2); Q[k]=c+d[k]/n[k][:,None]*(RAGGIO+.0014)
    return Q
def infittisci(p, lungo=4.2):
    """Contorno del viso a spigoli visibili (dodicesimo giro): dove la rete ha lati lunghi si aggiunge un punto a metà, non sulla corda ma sulla curva che le due normali descrivono. Orli e cuciture restano fermi, la pittura non cambia."""
    v=np.asarray(p.v,float); f=[tuple(map(int,q)) for q in p.f]; N=np.zeros_like(v); lati={}
    for q in f:
        a=v[list(q)]; n=np.cross(a[1]-a[0],a[2]-a[0]) if len(q)==3 else np.cross(a[2]-a[0],a[3]-a[1])
        for i,j in zip(q,q[1:]+q[:1]): N[i]+=n; lati[(min(i,j),max(i,j))]=lati.get((min(i,j),max(i,j)),0)+1
    N/=np.linalg.norm(N,axis=1)[:,None]+1e-12; orlo={k for e,c in lati.items() if c<2 for k in e}; nuovi={}; V,U,quali=[],[],[]
    for (a,b),c in lati.items():
        m=(v[a]+v[b])/2*[1e3,-1e3,1e3]; d=v[b]-v[a]; l=np.linalg.norm(d)*1e3
        if c<2 or l<lungo or not (1620<m[2]<1712 and m[1]>18) or (abs(m[0])<29 and m[2]>1664 and m[1]>112): continue      # la bocca ha già i suoi punti
        s=(d@N[a])*N[a]-(d@N[b])*N[b]; k=0 if a in orlo or b in orlo else 1.0; nuovi[(a,b)]=len(v)+len(V); V.append((v[a]+v[b])/2-s/8*k); U.append((p.uv[a]+p.uv[b])/2); quali.append((a,b))
    if not V: return
    F=[]; H=lambda i,j: nuovi.get((min(i,j),max(i,j)))
    for q in f:
        m=[H(i,j) for i,j in zip(q,q[1:]+q[:1])]; k=sum(x is not None for x in m); g=[x for i,y in zip(q,m) for x in ((i,) if y is None else (i,y))]
        if k==0: F.append(q)
        elif len(q)==4 and k==4: c=len(v)+len(V); e=np.array([V[x-len(v)] for x in m]); V.append(e.mean(0)*1.0+(e.mean(0)-v[list(q)].mean(0))*.9); U.append(p.uv[list(q)].mean(0)); quali.append(q); F+=[(q[0],m[0],c,m[3]),(m[0],q[1],m[1],c),(c,m[1],q[2],m[2]),(m[3],c,m[2],q[3])]
        elif len(q)==4 and k==2 and (m[0] is None)==(m[2] is None): F+=[(q[0],m[0],m[2],q[3]),(m[0],q[1],q[2],m[2])] if m[0] is not None else [(q[0],q[1],m[1],m[3]),(m[3],m[1],q[2],q[3])]
        elif len(q)==3 and k==3: F+=[(q[0],m[0],m[2]),(m[0],q[1],m[1]),(m[2],m[1],q[2]),(m[0],m[1],m[2])]
        else:      # gli altri: a ventaglio dal primo punto nuovo
            j=next(i for i,x in enumerate(g) if x>=len(v)); g=g[j:]+g[:j]; F+=[(g[0],g[i],g[i+1]) for i in range(1,len(g)-1)]
    p.v=np.vstack([v,V]); p.uv=np.vstack([p.uv,U]); p.f=F
    for a in (p.pesi,p.att):
        for k,q in list(a.items()): q=np.asarray(q); a[k]=np.concatenate([q,np.array([q[list(e)].mean(0) for e in quali])])
    # sotto il mento il contorno era fatto di quattro segmenti: si leviga, senza toccare la cucitura con il collo
    D,z=-p.v[:,1]*1e3,p.v[:,2]*1e3; w=liscio(1664,1652,z)*liscio(86,102,D); w[sorted(orlo)]=0; p.v=p.v+(liscia(p.v,[list(q) for q in p.f],14,.5)-p.v)*w[:,None]
    print('viso infittito:',len(v),'->',len(p.v),'punti,',sum(len(q)-2 for q in f),'->',sum(len(q)-2 for q in F),'triangoli')
def applica(pezzi, corti=False):
    """Tutti i pezzi della testa, sul posto. La prima volta prende la misura dal volto."""
    for p in pezzi:
        if p.nome=='testa': prepara(p.v,p.f)
    for p in pezzi:
        if p.nome in ('testa','scollo','massa','capelli','legaccio'): p.v=deforma(p.v,None,p.nome)
        if corti and p.nome=='capelli':      # taglio corto: l'orecchio resta scoperto, le punte si fermano sopra
            x,D,z=np.abs(p.v[:,0])*1e3,-p.v[:,1]*1e3,p.v[:,2]*1e3; f=liscio(60,68,x)*liscio(16,26,D)*liscio(70,60,D); p.v[:,2]-=np.minimum(z-1766,0)*f*.85/1e3
        if p.nome=='testa': infittisci(p)
