"""Le ultime pose di chi muore, scolpite a mano (30/12/2026, decimo giro). Per ogni corpo decido io come restano schiena, collo, testa, braccia, zampe; il calcolo trova solo il peso: che cosa tocca terra e dove si appoggia ogni zampa, senza che una entri nell'altra.
Movimento fatto da noi, nessuna libreria. Le bestie hanno tre pose (colpite in faccia, di lato, da dietro), le persone cinque (di schiena, tre quarti di schiena, di fianco, tre quarti di pancia, a faccia in giu'); ognuna sul fianco sinistro e, allo specchio, sul destro.
1. pose_a_terra_esporta.txt spiega come tirare fuori scheletri e pelli dai modelli del gioco (un .json per corpo) nella cartella CORPI.
2. CORPI=cartella python pose_a_terra.py lupo,orso,predone      calcola e fotografa in creta, da quattro lati e dall'alto: creta_<corpo>.jpg. Si guarda, si corregge POSE o UMANI, si rifa'.
3. CORPI=cartella python pose_a_terra.py scrivi                  scrive apps/client/src/gioco/pose-a-terra.ts
Serve bpy (Blender 5) e scipy. In gioco ci pensa apps/client/src/gioco/adagia.ts."""
import os, sys, time, json, math, numpy as np
from scipy.spatial.transform import Rotation as R
from scipy.optimize import least_squares
D=os.path.join(os.environ.get('CORPI','.'),'')
class Corpo:
    def __init__(s,nome,fitto=1):
        d=json.load(open(D+nome+'.json')); s.nome=nome; s.O=d['ossa']; s.n=len(s.O); s.nomi=[o['n'] for o in s.O]; s.id={n:i for i,n in reversed(list(enumerate(s.nomi)))}; s.p=[o['p'] for o in s.O]
        s.t=np.array([o['t'] for o in s.O]); s.q=[R.from_quat(o['q']) for o in s.O]; s.sc=np.array([o['s'] for o in s.O]); s.riposo=[None]*s.n
        for i in range(s.n): s.riposo[i]=s.q[i] if s.p[i]<0 else s.riposo[s.p[i]]*s.q[i]
        V=[];I=[];W=[];F=[];INV={};k=0; s.bi=[]
        for m in d['maglie']:
            p=np.array(m['pos']).reshape(-1,3); si=np.array(m['si']).reshape(-1,4); sw=np.array(m['sw']).reshape(-1,4); b=np.array(m['bind']).reshape(4,4).T; p=p@b[:3,:3].T+b[:3,3]
            oss=np.array(m['ossa']); I.append(oss[si]); 
            for a,o in enumerate(oss): INV[int(o)]=np.array(m['inv'][a]).reshape(4,4).T
            V.append(p); W.append(sw/np.maximum(sw.sum(1,keepdims=True),1e-9)); f=np.array(m['idx'] if m['idx'] else range(len(p))).reshape(-1,3); F.append(f+k); k+=len(p)
        s.V=np.vstack(V); s.I=np.vstack(I); s.W=np.vstack(W); s.F=np.vstack(F); s.INV=np.tile(np.eye(4),(s.n,1,1))
        for o,m in INV.items(): s.INV[o]=m
        s.capo=s.I[np.arange(len(s.I)),s.W.argmax(1)]      # osso principale di ogni punto
        # posa di nascita (dritta e simmetrica): i giri si contano da li'
        s.N=[None]*s.n; ha=set(int(o) for o in INV)
        for i in range(s.n):
            if i in ha: m=np.linalg.inv(s.INV[i])[:3,:3]; s.N[i]=R.from_matrix(m/np.linalg.norm(m,axis=0))
            else: s.N[i]=s.q[i] if s.p[i]<0 else s.N[s.p[i]]*s.q[i]
        s.ha=ha; s.zero=s.fk({})[0]; s.k=s.zero[s.id['bacino'],1,3]
    def fk(s,posa,corpo=None):
        """posa: osso -> (x,y,z) gradi o Rotation, giri in assi del corpo rispetto al padre, contati dalla posa di nascita"""
        if not hasattr(s,'Nm'):
            s.Nm=[r.as_matrix() for r in s.N]; s.L0=[s.Nm[i] if s.p[i]<0 else s.Nm[s.p[i]].T@s.Nm[i] for i in range(s.n)]; s.figli=[[j for j in range(s.n) if s.p[j]==i] for i in range(s.n)]
        M=np.zeros((s.n,4,4)); M[:,3,3]=1; loc={}
        for i in range(s.n):
            a=posa.get(s.nomi[i]); pa=s.p[i]
            if a is None: q=s.L0[i]
            else: g=a.as_matrix() if isinstance(a,R) else R.from_euler('xyz',a,degrees=True).as_matrix(); q=g@s.Nm[i] if pa<0 else s.Nm[pa].T@g@s.Nm[i]
            loc[s.nomi[i]]=q
            if pa<0: M[i,:3,:3]=q*s.sc[i]; M[i,:3,3]=s.t[i]
            else: P=M[pa]; M[i,:3,:3]=P[:3,:3]@q*s.sc[i]; M[i,:3,3]=P[:3,:3]@s.t[i]+P[:3,3]
        if corpo is not None:
            C,b=corpo; T=np.eye(4); T[:3,:3]=C.as_matrix(); T[:3,3]=np.array(b)-C.apply(M[s.id['bacino'],:3,3]); M=T@M
        return M,loc
    def pelle(s,M,sel=None):
        V=s.V if sel is None else s.V[sel]; I=s.I if sel is None else s.I[sel]; W=s.W if sel is None else s.W[sel]
        A=(M@s.INV)[:,:3,:]; h=np.c_[V,np.ones(len(V))]; return np.einsum('nk,nkij,nj->ni',W,A[I],h)
_b=None
def foto(corpi,uscita,viste=None,w=420,h=300,campioni=12):
    """corpi: [(punti,facce)] ; una riga di viste per corpo"""
    global _b
    import bpy; from PIL import Image
    viste=viste or [('davanti alla pancia',0,16),('dalla schiena',180,16),('dalla testa',90,18),('dalla coda',270,18),('tre quarti',35,38),('dall alto',0,89)]
    im=Image.new('RGB',((w+2)*len(viste),(h+2)*len(corpi)),'white')
    for r,(P,F) in enumerate(corpi):
        bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=campioni; sc.cycles.use_denoising=False; sc.cycles.max_bounces=2; sc.render.resolution_x=w; sc.render.resolution_y=h; sc.render.image_settings.file_format='JPEG'; sc.view_settings.view_transform='Standard'
        Q=np.c_[P[:,0],-P[:,2],P[:,1]]; me=bpy.data.meshes.new('c'); me.from_pydata(Q.tolist(),[],F.tolist()); me.shade_smooth(); ob=bpy.data.objects.new('c',me); sc.collection.objects.link(ob)
        mt=bpy.data.materials.new('creta'); mt.use_nodes=True; mt.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.62,.5,.42,1); mt.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.9; me.materials.append(mt)
        c=Q.mean(0); g=bpy.data.meshes.new('t'); e=6; g.from_pydata([(-e,-e,0),(e,-e,0),(e,e,0),(-e,e,0)],[],[(0,1,2,3)]); go=bpy.data.objects.new('t',g); sc.collection.objects.link(go); mg=bpy.data.materials.new('t'); mg.use_nodes=True; mg.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.35,.42,.3,1); g.materials.append(mg)
        wo=bpy.data.worlds.new('w'); sc.world=wo; wo.use_nodes=True; wo.node_tree.nodes['Background'].inputs[0].default_value=(.8,.85,.95,1); wo.node_tree.nodes['Background'].inputs[1].default_value=.7
        so=bpy.data.lights.new('s','SUN'); so.energy=2.6; so.angle=.1; sob=bpy.data.objects.new('s',so); sob.rotation_euler=(.6,.35,.5); sc.collection.objects.link(sob)
        ca=bpy.data.cameras.new('k'); ca.type='ORTHO'; L=max(np.ptp(Q[:,0]),np.ptp(Q[:,1])); ca.ortho_scale=L*1.15; co=bpy.data.objects.new('k',ca); sc.collection.objects.link(co); sc.camera=co
        import mathutils; mid=mathutils.Vector((float((Q[:,0].max()+Q[:,0].min())/2),float((Q[:,1].max()+Q[:,1].min())/2),float(Q[:,2].max()*.4)))
        for i,(n,az,el) in enumerate(viste):
            a=np.radians(az);b=np.radians(el); di=mathutils.Vector((np.cos(a)*np.cos(b),-np.sin(a)*np.cos(b),np.sin(b))); co.location=mid+di*8; co.rotation_euler=(-di).to_track_quat('-Z','Y').to_euler()
            sc.render.filepath=D+'_v%d.jpg'%os.getpid(); bpy.ops.render.render(write_still=True); im.paste(Image.open(D+'_v%d.jpg'%os.getpid()),(i*(w+2),r*(h+2)))
    im.save(uscita,quality=88)
GR={'bacino':'bacino','lombi':'lombi','dorso':'dorso','torace':'torace','scapola_s':'torace','scapola_d':'torace','collo1':'collo1','collo2':'collo2','testa':'testa','naso':'testa'}
def gruppi(c,rng):
    G={}
    for i in range(len(c.V)):
        n=c.nomi[c.capo[i]]; j=c.capo[i]
        while n not in GR and not n.startswith(('omero','avamb','mano','ditaA','femore','tibia','piede','ditaP','coda','maglia')):
            j=c.p[j]
            if j<0: n=None; break
            n=c.nomi[j]
        if n is None or n.startswith('maglia'): continue
        G.setdefault(GR.get(n,n),[]).append(i)
    return {g:rng.permutation(v)[:80] for g,v in G.items()}
ZA=[('femore','tibia','piede','ditaP'),('omero','avambraccio','mano','ditaA')]
def risolvi(c,prof,raggi,affonda=.018,mostra=False):
    if c.nome in('orso','cinghiale'): affonda=.034 # pesa: l'erba e il pelo si schiacciano
    """prof: osso -> giro di profilo (x) e prefer. y,z. Incognite: altezza, rollio, beccheggio del corpo; y di collo, testa, coda; z (e un po' y) delle zampe"""
    k=c.k/.64; G=gruppi(c,np.random.default_rng(3)); nomi=list(G); sel=np.concatenate([G[g] for g in nomi]); tagli=np.cumsum([0]+[len(G[g]) for g in nomi]); schiena=prof.get('_schiena',0); base=R.from_euler('z',-90-schiena,degrees=True)
    var=[('_h',0,.05*k),('_r',0,.012 if schiena else .35),('_b',0,.03 if schiena else .25)]      # chi e' rovesciato sulla schiena ci resta
    for o in ('lombi','dorso','torace'): 
        if o in c.id: var.append((o+'.y',0,.12))
    for o in ('collo1','collo2','testa'): var.append((o+'.y',np.radians(prof.get('_muso',0)),.35))      # _muso: di quanto il grugno scende sull'erba
    for o in ('coda1','coda2','coda3','coda4','coda5'):
        if o in c.id: var.append((o+'.y',0,.35))
    for l in 'sd':
        for z in ZA:
            var+= [(z[0]+'_'+l+'.z',np.radians(prof.get('_apre',{}).get(z[0]+'_'+l,0)),.15 if schiena else .6),(z[0]+'_'+l+'.y',0,.35),(z[1]+'_'+l+'.z',0,.16),(z[2]+'_'+l+'.z',0,.2)]
            if z[0]=='omero': var.append(('scapola_'+l+'.z',0,.2))
    larg=np.ptp(np.percentile(c.V[G['torace']] if 'torace' in G else c.V,[5,95],axis=0)[:,0])/2; h0=larg
    def posa(x):
        d={o:list(a) for o,a in prof.items() if not o.startswith('_')}; g={}
        for (n,_,_),v in zip(var,x):
            if n[0]=='_': g[n]=v
            else:
                o,a=n.split('.'); e=d.setdefault(o,[0,0,0]); e['xyz'.index(a)]+=np.degrees(v)
        C=R.from_euler('y',0)*base*R.from_euler('z',g['_r'])*R.from_euler('y',g['_b']); 
        return d,(C,[0,h0+g['_h'],0])
    ids={n:c.id[n] for n in c.nomi if n in c.id}
    def seg(M,a,b): return M[ids[a],:3,3],M[ids[b],:3,3]
    pf=np.linspace(0,1,5)
    def dist(M,s1,s2):
        a,b=seg(M,*s1); p,q=seg(M,*s2); A=a+(b-a)*pf[:,None]; B=p+(q-p)*pf[:,None]; return np.sqrt(((A[:,None]-B[None])**2).sum(-1)).min()
    coppie=[]
    for z in ZA:
        S=[(z[i]+'_%s',z[i+1]+'_%s') for i in range(3)]
        for i,a in enumerate(S):
            for j,b in enumerate(S): coppie.append(((a[0]%'s',a[1]%'s'),(b[0]%'d',b[1]%'d'),raggi[min(i,2)]+raggi[min(j,2)]))
    def costo(x,dett=False):
        d,Cb=posa(x); M,_=c.fk(d,Cb); P=c.pelle(M,sel); r=[]; info={}
        for i,g in enumerate(nomi):
            y=P[tagli[i]:tagli[i+1],1]; b=np.percentile(y,6); info[g]=b; t=-affonda*k; su=g.endswith('_d'); dentro=min(0,b-t)
            r.append(dentro*60/k)
            if g.startswith('coda') : r.append((b-t)*8/k)
            elif su: r.append((y.mean())*(3 if g[:4] in('dita','pied','mano') else 1.6)/k*prof.get('_cade',.06 if schiena else 1))      # _cade: quanto le zampe di sopra pesano verso l'erba. Solo quelle del cinghiale, corte, restano a mezz'aria
            elif g in('lombi','dorso','collo1'): r.append((b-t)*3/k)
            else: r.append((b-t)*(16 if g in('bacino','torace','testa') else (.3 if g[:3] in('fem','tib','pie','dit','ome','ava','man') else 1.2) if schiena else 9)*(1.6 if g=='testa' and c.nome=='cinghiale' else 1)/k)
        for a,b,m in coppie: r.append(min(0,dist(M,a,b)-m*k)*45/k)
        r+= [(v-v0)/s*.12 for v,(n,v0,s) in zip(x,var)]
        return (np.array(r),info) if dett else np.array(r)
    x=np.array([v0 for _,v0,_ in var],float); f=least_squares(costo,x,method='trf',max_nfev=60,x_scale=[s for _,_,s in var],diff_step=1e-3); r,info=costo(f.x,True); d,Cb=posa(f.x)
    if mostra: print({g:round(v*100,1) for g,v in info.items()}); print({n:(round(np.degrees(v)) if n!='_h' else round(v,3)) for (n,_,_),v in zip(var,f.x)},'costo',round(float((r**2).sum()),3))
    return d,Cb
RAG={'lupo':(.045,.03,.025),'volpe':(.045,.03,.025),'cinghiale':(.07,.04,.03),'orso':(.1,.08,.065)}
def P(sch,col,testa,coda,ds,dd,as_,ad,boc=-9):
    """giri di profilo: schiena, collo, testa, coda; zampa dietro sotto/sopra, davanti sotto/sopra (coscia, stinco, piede, dita)"""
    d={}
    for n,v in zip(('lombi','dorso','torace'),sch): d[n]=(v,0,0)
    for n,v in zip(('collo1','collo2'),col): d[n]=(v,0,0)
    d['testa']=(testa,0,0); d['mandibola']=(boc,0,0)
    for i,v in enumerate(coda): d['coda%d'%(i+1)]=(v,0,0)
    for l,z,v in(('s',ZA[0],ds),('d',ZA[0],dd),('s',ZA[1],as_),('d',ZA[1],ad)):
        for n,x in zip(z,v): d[n+'_'+l]=(x,0,0)
    return d
POSE={
 'lupo':[P((3,3,2),(14,6),-12,(20,-6,-5),(-26,12,-18,28),(2,-6,-12,34),(-22,-34,34,30),(8,-38,58,24)),
         P((-2,-3,-3),(6,4),-22,(34,4,6),(4,-14,-6,30),(-30,22,-22,34),(4,-34,60,34),(-18,-40,70,40)),
         P((5,5,4),(18,8),-4,(14,8,6),(-34,24,-20,30),(-14,2,-14,36),(6,-30,60,26),(-24,-44,46,30))],
 'volpe':[P((6,7,5),(16,8),-4,(6,-4,-6,-6),(-34,20,-22,30),(-8,4,-16,36),(-24,-40,50,30),(4,-44,70,24)),
         P((-4,-4,-3),(8,2),-24,(26,6,6),(14,-20,-8,32),(-6,-4,-18,34),(-12,-34,60,34),(-24,-36,68,42)),
         P((2,2,1),(12,4),-14,(-8,-10,-8,-6),(-12,-2,-12,34),(10,-10,-8,30),(-34,-20,24,34),(-6,-44,70,24))],
 'cinghiale':[P((-2,-3,-3),(-10,-8),-14,(4,),(34,-20,-14,40),(6,30,-46,50),(-44,-18,34,34),(-4,-52,84,46),-20),
         P((-3,-3,-2),(-8,-8),-16,(14,),(8,26,-44,50),(40,-14,-26,44),(-20,-50,74,40),(-34,-34,66,44),-20),
         P((3,3,2),(-6,-6),-12,(-10,),(4,24,-44,48),(28,0,-34,48),(-38,-30,56,40),(-2,-58,88,46),-20)],
 'orso':[P((4,5,4),(10,6),2,(),(-34,22,-12,20),(-6,6,-6,26),(-34,-40,30,20),(6,-46,50,20)),
         P((-1,-1,0),(6,2),-14,(),(2,-6,-2,24),(-34,26,-16,26),(-6,-34,40,20),(-40,-30,28,24)),
         P((2,3,2),(8,4),-6,(),(-10,4,-6,22),(8,-8,-2,26),(-46,-24,24,20),(-16,-50,56,22))],
}
POSE['iena']=[P((4,4,3),(12,4),-10,(16,-4,-4),(-30,16,-18,28),(-4,-2,-12,34),(-26,-30,30,30),(4,-36,54,24)),P((-3,-3,-3),(4,0),-20,(30,4,6),(10,-16,-6,30),(-14,8,-22,34),(-14,-30,56,34),(-26,-34,66,42)),P((6,6,5),(18,8),-2,(10,8,6),(-42,28,-20,30),(-24,12,-14,36),(16,-40,56,26),(-6,-50,46,30))]; RAG['iena']=RAG['lupo']
def salva(c,d,Cb):
    """le ossa in assi locali, per il fianco sinistro e (allo specchio) per il destro"""
    M,_=c.fk(d,Cb); S=np.diag([-1.,1,1]); W=M[:,:3,:3]/np.linalg.norm(M[:,:3,:3],axis=1,keepdims=True); G=[W[i]@c.Nm[i].T for i in range(c.n)]
    sp=lambda n: n[:-2]+('_d' if n.endswith('_s') else '_s') if n.endswith(('_s','_d')) else n
    out=[]; oss=[n for n in c.nomi if n and (n in d or n in('scapola_s','scapola_d','bacino') or n.startswith('coda'))]
    for lato in(0,1):
        w={}
        for i in range(c.n):
            j=c.id.get(sp(c.nomi[i]),i) if lato else i; w[i]=(S@G[j]@S@c.Nm[i]) if lato else W[i]
        b=M[c.id['bacino'],:3,3]; to=M[c.id['torace'],:3,3]-b; dr=np.arctan2(-to[0] if lato else to[0],to[2]); q={}
        for n in oss:
            i=c.id[n]; r=w[i] if n=='bacino' else w[c.p[i]].T@w[i]; v=R.from_matrix(r).as_quat(); v=-v if v[3]<0 else v; q[n]=[round(float(x),4) for x in v]
        out.append(dict(alto=round(float(b[1]),4),dir=round(float(dr),4),q=q))
    return out
for i,g in enumerate((20,26,22)): POSE['cinghiale'][i].update(_schiena=g,_muso=14,_apre=[dict(femore_d=-12,omero_d=-10,femore_s=8,omero_s=14),dict(femore_d=-8,omero_d=-16,femore_s=14,omero_s=8),dict(femore_d=-14,omero_d=-8,femore_s=6,omero_s=16)][i])      # zampe corte e corpo alto: coricato giusto sul fianco, dalla parte della pancia pareva in piedi. Cosi' mostra il ventre e le zampe restano per aria, molli
# (dodicesimo giro) le zampe di sopra non stanno ritte per aria e non si aprono a X: gomito e ginocchio si piegano e ricadono davanti al ventre, una piu' avanti dell'altra. Il corpo pesa sul fianco, appena rovesciato: basta a mostrare un filo di ventre
def _molla(d,schiena,muso,cosce,braccia,apre,cade=.5,curva=None,sotto=None):
    """cosce, braccia: giri di profilo delle due zampe di sopra (coscia, stinco, piede, dita; omero, avambraccio, mano, dita); apre: (dietro sotto, dietro sopra, davanti sotto, davanti sopra), sopra zero ricade verso l'erba"""
    for z,v in ((ZA[0],cosce),(ZA[1],braccia)):
        for n,x in zip(z,v): d[n+'_d']=(x,0,0)
    if curva:      # schiena e collo che si chiudono verso il ventre: chi corre e' disteso, chi e' morto e' un mucchio
        for n,x in zip(('lombi','dorso','torace','collo1','collo2','testa'),curva): d[n]=(x,0,0)
    if sotto:
        for z,v in zip(ZA,sotto):
            for n,x in zip(z,v): d[n+'_s']=(x,0,0)
    d.update(_schiena=schiena,_muso=muso,_cade=cade,_apre=dict(femore_s=apre[0],femore_d=apre[1],omero_s=apre[2],omero_d=apre[3]))
MOLLI={
 # (31/12, quindicesimo giro) la coscia di sopra era cosi' chiusa verso il muso che entrava nella pancia: ne usciva solo lo stinco, scuro, e pareva una zampa grigia staccata. Adesso scende davanti al ventre e si vede tutta, dall'anca al piede
 'orso':[(7,10,(-14,44,-26,18),(8,-62,48,34),(6,6,6,26)),(9,14,(4,34,-22,22),(-34,-58,60,34),(6,8,6,18)),(6,8,(-22,40,-24,20),(-8,-70,56,34),(4,5,8,26))],
 'lupo':[(13,8,(-26,60,-42,36),(8,-70,76,40),(8,26,10,28),.5,(7,7,6,15,9,-8),((0,16,-22,32),(-14,-34,42,34))),
         (15,12,(8,34,-40,40),(44,-98,84,46),(8,22,8,26),.5,(5,6,7,24,18,8),((30,0,-14,36),(20,-60,50,38))),
         (11,8,(-68,76,-44,36),(14,-62,72,40),(6,24,10,28),.5,(12,12,11,30,22,8),((-46,46,-30,32),(-4,-50,54,36)))],
}
# il cinghiale ha il corpo alto e le zampe corte: resta piu' rovesciato degli altri (coricato giusto pareva in piedi), ma ginocchio e gomito cedono anche a lui
MOLLI['cinghiale']=[(14,14,(-2,86,-76,46),(18,-92,92,46),(6,34,8,22),.9,None,((-34,62,-60,48),(-30,-50,62,40))),
                    (17,14,(-44,104,-78,46),(-34,-78,94,46),(6,34,8,22),.9,None,((-6,72,-66,46),(4,-72,72,46))),
                    (15,14,(-28,88,-78,44),(8,-98,92,46),(6,34,8,24),.9,None,((-38,72,-56,50),(34,-104,72,46)))]
MOLLI['iena']=[(a+2,b,tuple(x-(4 if j==0 else 0) for j,x in enumerate(c)),tuple(x+(5 if j==0 else 0) for j,x in enumerate(d)),*e) for a,b,c,d,*e in MOLLI['lupo']]      # stesse ossa, stesso abbandono
MOLLI['volpe']=[(a-5,*r) for a,*r in MOLLI['lupo']]
for n in MOLLI:
    for i,m in enumerate(MOLLI[n]): _molla(POSE[n][i],*m)
FUORI=('arco','corda','freccia','rete','fiamma','cat','brace','manto','sca','scb','lembo','asta','telo','palo','campana','stoffa','falda','lanterna','acc_arco','arco_freccia')
PEZZI=('bacino','lombi','dorso','torace','collo','testa')
def gruppi_u(c,rng):
    G={}
    for i in range(len(c.V)):
        j=c.capo[i]; n=c.nomi[j]
        while True:
            if n.startswith(FUORI): n=None; break
            if n in PEZZI or n in('arma','arma_p','arma_l','arma_m') or n[:-2] in('omero','avambraccio','mano','femore','tibia','piede','punta','clavicola'): break
            j=c.p[j]
            if j<0: n=None; break
            n=c.nomi[j]
        if n is None: continue
        n='torace' if n.startswith('clavicola') else 'arma' if n.startswith('arma') else n
        G.setdefault(n,[]).append(i)
    return {g:rng.permutation(v)[:80] for g,v in G.items()}
def risolvi_u(c,prof,mostra=False,affonda=.02):
    k=c.k/.95; G=gruppi_u(c,np.random.default_rng(3))
    P0=c.pelle(c.zero)
    G.pop('arma',None) # l'arma cade per conto suo (arma-a-terra.ts)
    if 'arma' in G and np.ptp(P0[G['arma']],axis=0).max()<.12: G.pop('arma')
    nomi=list(G); sel=np.concatenate([G[g] for g in nomi]); tagli=np.cumsum([0]+[len(G[g]) for g in nomi]); roll=prof.get('_roll',0); base=R.from_euler('x',-90,degrees=True)*R.from_euler('y',roll,degrees=True)
    var=[('_h',0,.06*k),('_r',0,.2),('_b',0,.12)]
    for o,s in (('lombi',.12),('dorso',.12),('torace',.12),('collo',.25),('testa',.25)):
        if o in c.id: var+=[(o+'.x',0,s),(o+'.y',0,s)]
    for l in 'sd':
        var+=[('clavicola_%s.z'%l,0,.12),('omero_%s.x'%l,0,.35),('omero_%s.y'%l,0,.5),('omero_%s.z'%l,0,.25),('avambraccio_%s.x'%l,0,.3),('mano_%s.x'%l,0,.4),('mano_%s.z'%l,0,.3),
              ('femore_%s.x'%l,0,.25),('femore_%s.y'%l,0,.4),('femore_%s.z'%l,0,.2),('tibia_%s.x'%l,0,.3),('piede_%s.x'%l,0,.3),('piede_%s.y'%l,0,.3),('piede_%s.z'%l,0,.2)]
        if l=='d' and 'arma' in G: var+=[('mano_d.y',0,.7)]
    id=c.id; Z=c.zero[:,:3,3]
    def raggio(g,a,b):
        if g not in G: return .04*k
        p=P0[G[g]]; d=Z[id[b]]-Z[id[a]]; t=np.clip((p-Z[id[a]])@d/(d@d),0,1); return float(np.percentile(np.linalg.norm(p-Z[id[a]]-t[:,None]*d,axis=1),45))
    seg=[];
    for l in 'sd':
        for a,b in(('femore','tibia'),('tibia','piede'),('omero','avambraccio'),('avambraccio','mano')): seg.append((a+'_'+l,b+'_'+l,raggio(a+'_'+l,a+'_'+l,b+'_'+l)))
    tr=('bacino','collo',raggio('torace','lombi','collo')); te=('collo','testa',.075*k); seg+=[tr,te]
    cop=[(i,j) for i in range(8) for j in range(4 if i<4 else 8,8) if 0]
    cop=[(i,j) for i in range(10) for j in range(i+1,10) if not (i//4==j//4 and i//2==j//2 and i<8) and not (j==8 and i in(0,2,4,6)) and not(i==8)]
    f5=np.linspace(0,1,6)
    grosso=c.nome.startswith('bruto') # cosce grosse: la carne si schiaccia, non le allarga a V
    if grosso and roll==180: st=18 if c.nome=='bruto' else 6; prof=dict(prof); prof.update({'femore_s':(prof['femore_s'][0],prof['femore_s'][1],prof['femore_s'][2]-st),'femore_d':(prof['femore_d'][0],prof['femore_d'][1],prof['femore_d'][2]+st)}) # a faccia in giu' le sue gambe partono gia' larghe
    def posa(x):
        d={o:list(a) for o,a in prof.items() if o[0]!='_'}; g={}
        for (n,_,_),v in zip(var,x):
            if n[0]=='_': g[n]=v
            else: o,a=n.split('.'); d.setdefault(o,[0,0,0])['xyz'.index(a)]+=np.degrees(v)
        return d,(R.from_euler('x',g['_b'])*base*R.from_euler('y',g['_r']),[0,.11*k+g['_h'],0])
    LEG=prof.get('_aria',{}); su=prof.get('_piega','d'); ang=lambda a,b:np.degrees(np.arccos(np.clip(a@b/np.linalg.norm(a)/np.linalg.norm(b),-1,1))); fuori=lambda a,lo,hi:max(0,lo-a)+min(0,hi-a)
    def costo(x,dett=False):
        d,Cb=posa(x); M,_=c.fk(d,Cb); P=c.pelle(M,sel); r=[]; info={}
        for i,g in enumerate(nomi):
            y=P[tagli[i]:tagli[i+1],1]; b=np.percentile(y,6); info[g]=b; t=-affonda*k; r.append(min(0,b-t)*60/k); q=LEG.get(g,None)
            if q is not None: r.append((b-q*k)*4/k)
            elif g=='arma': r.append((np.percentile(y,90)-b)*7/k); r.append((b-t)*8/k)
            elif g in('lombi','dorso','collo'): r.append((b-t)*3/k)
            else: r.append((b-t)*(16 if g in('bacino','torace','testa') else 10)/k)
        A=np.array([M[id[a],:3,3] for a,_,_ in seg]); B=np.array([M[id[b],:3,3] for _,b,_ in seg]); Q=A[:,None]+(B-A)[:,None]*f5[None,:,None]; 
        for i,j in cop: r.append(min(0,np.sqrt(((Q[i][:,None]-Q[j][None])**2).sum(-1)).min()-(seg[i][2]+seg[j][2])*(.62 if grosso and i in(0,4) and j in(0,4) else .9))*40/k)
        # (30/12, quattordicesimo giro) in OGNI posa, non in media: un ginocchio piegato di 56-67 gradi, l'altro di 12-21, le cosce aperte di 22-33. Mai due binari dritti, mai un mucchio
        gi={l:180-ang(M[id['femore_'+l],:3,3]-M[id['tibia_'+l],:3,3],M[id['piede_'+l],:3,3]-M[id['tibia_'+l],:3,3]) for l in 'sd'}; co=ang(M[id['tibia_s'],:3,3]-M[id['femore_s'],:3,3],M[id['tibia_d'],:3,3]-M[id['femore_d'],:3,3]); info['ginocchia']=(gi[su]+gi['s' if su=='d' else 'd']/1000)/100; info['cosce']=co/100
        r+=[max(0,M[id['piede_'+l],1,3]-.085*k)*30/k for l in 'sd']      # il piede si corica anche lui: in punta di dita la caviglia restava un palmo per aria
        r+=[fuori(gi[su],56,67)*.25,fuori(gi['s' if su=='d' else 'd'],12,21)*.25,fuori(co,22,32.5)*.5]
        # e si deve VEDERE dalla camera, che guarda da bassa: gambe piegate solo in piano, di lato sull'erba, parevano ancora due binari. Dai due fianchi: ginocchio di almeno 30 gradi e piedi lontani 24 cm
        ax=M[id['collo'],:3,3]-M[id['bacino'],:3,3]; az=math.atan2(ax[0],ax[2]); vg=[]; vp=[]
        for s in(1,-1):
            a=az+s*math.pi/2; g=-np.array([math.sin(a)*.927,.375,math.cos(a)*.927]); q=np.cross(g,[0,1,0]); q/=np.linalg.norm(q); q=np.array([q,np.cross(q,g)]); p=lambda n:q@M[id[n],:3,3]; vg.append(max(ang(p('tibia_'+l)-p('femore_'+l),p('piede_'+l)-p('tibia_'+l)) for l in 'sd')); vp.append(np.linalg.norm(p('piede_s')-p('piede_d'))/k)
        info['si_vede']=min(vg)/100; info['piedi']=min(vp); r+=[min(0,v-30)*.09 for v in vg]+[min(0,v-.24)*16 for v in vp]
        r+=[(v-v0)/s*.13 for v,(n,v0,s) in zip(x,var)]
        return (np.array(r),info) if dett else np.array(r)
    f=least_squares(costo,np.zeros(len(var)),method='trf',max_nfev=50,x_scale=[s for _,_,s in var],diff_step=1e-3); r,info=costo(f.x,True)
    if mostra: print({g:round(v*100,1) for g,v in info.items()}); print({n:(round(np.degrees(v)) if n!='_h' else round(v,3)) for (n,_,_),v in zip(var,f.x)},'costo',round(float((r**2).sum()),3))
    return posa(f.x)
def U(roll,sch,testa,bs,bd,gs,gd,aria={},piega='d'):
    """sch: (piega avanti, torce) di tutta la schiena; testa (piega, gira, reclina); braccio: omero(avanti,torce,apre), gomito, polso; gamba: coscia(piega,torce,apre), ginocchio, piede"""
    d={'_roll':roll,'_aria':aria,'_piega':piega}
    for o in('lombi','dorso','torace'): d[o]=(sch[0]/3,sch[1]/3,0)
    d['collo']=(testa[0]*.4,testa[1]*.45,testa[2]*.5); d['testa']=(testa[0]*.6,testa[1]*.55,testa[2]*.5)
    for l,s,b,g in(('s',1,bs,gs),('d',-1,bd,gd)):
        (x,y,z),e,p=b; d['omero_'+l]=(x,y*s,z*s); d['avambraccio_'+l]=(-e,0,0); d['mano_'+l]=(p,0,0)
        (x,y,z),e,p=g; d['femore_'+l]=(-x,y*s,z*s); d['tibia_'+l]=(e,0,0); d['piede_'+l]=(p,0,0)
    return d
# braccio: apre 0 = lungo il fianco, 90 = in fuori; torce +90 = avambraccio verso la testa, -90 = verso i piedi
UMANI=[
 # 30/12, tredicesimo giro: gambe mai dritte a V e braccia mai a croce. Un corpo molle ha i gomiti e le ginocchia piegati e le cosce vicine
 # supino: un braccio piegato con la mano accanto alla testa, l'altro molle lungo il fianco, una gamba piegata in fuori, testa girata
 U(-8,(0,6),(-4,48,8),((0,85,40),78,10),((0,-70,20),42,-10),((26,52,10),56,25),((4,20,6),18,35),{},'s'),
 # tre quarti di schiena: spalle a terra, bacino ruotato, gambe cadute tutt'e due dalla stessa parte
 U(66,(6,-58),(2,-30,4),((-6,80,66),74,10),((-6,-70,38),58,0),((14,0,2),18,25),((48,-8,-8),58,25),{'femore_d':.10,'tibia_d':.04,'piede_d':.02,'torace':-.02}),
 # di fianco: braccio sotto disteso davanti, quello sopra che ricade sull'erba, ginocchia a meta'
 U(92,(16,-6),(10,10,-20),((-78,0,16),42,0),((-62,-10,-14),52,10),((6,0,0),18,25),((42,2,-8),58,25),{'omero_d':.16,'avambraccio_d':.02,'mano_d':-.02,'femore_d':.13,'tibia_d':.03,'piede_d':-.01}),
 # tre quarti di pancia: un ginocchio in avanti che lo tiene, un braccio su piegato, uno molle lungo il fianco
 U(150,(4,-14),(-4,34,0),((-24,70,92),84,0),((18,-30,24),36,0),((2,6,0),17,30),((28,34,4),58,20)),
 # a faccia in giu', testa girata: il braccio di qua molle lungo il fianco, quello di la' piegato accanto alla testa, le gambe vicine
 U(180,(0,4),(-8,-62,0),((14,-50,20),34,0),((-8,84,76),92,0),((2,16,0),17,40),((12,66,22),54,35)),
]
def scrivi():
    import glob; o={}
    for f in sorted(glob.glob(D+'posa_*.json')): o.update(json.load(open(f)))
    s="// Generato da art/sorgenti/mostri/pose_a_terra.py: le pose finali di chi muore, scolpite in creta. Per ogni corpo le sue pose, ognuna sul fianco sinistro e sul destro. Non si tocca a mano.\nimport type { Adagiata } from './adagia.ts';\nexport const POSE_A_TERRA: Record<string, readonly (readonly [Adagiata, Adagiata])[]> = {\n"
    for n,v in o.items(): s+=f"  {n}: [\n"+''.join('    ['+', '.join('{ alto: %g, dir: %g, q: { %s } }'%(a['alto'],a['dir'],', '.join('%s: [%s]'%(k,', '.join('%g'%x for x in q)) for k,q in a['q'].items())) for a in p)+'],\n' for p in v)+"  ],\n"
    s+="};\n"; open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../apps/client/src/gioco/pose-a-terra.ts'),'w').write(s); print({k:len(v) for k,v in o.items()},len(s))
if __name__=='__main__':
    if sys.argv[1]=='scrivi': scrivi(); sys.exit()
    for n in sys.argv[1].split(','):
        c=Corpo(n); bestia=n in POSE; L=[]; T=[]
        for j,p in enumerate(POSE[n] if bestia else UMANI):
            t=time.time(); d,Cb=risolvi(c,p,RAG[n],mostra=True) if bestia else risolvi_u(c,p,mostra=True); M,_=c.fk(d,Cb); L.append((c.pelle(M),c.F)); T.append(salva(c,d,Cb)); print(n,j,round(time.time()-t,1),'s',flush=True)
        json.dump({n:T},open(D+'posa_'+n+'.json','w')); foto(L,D+'creta_'+n+'.jpg',w=300,h=220)
