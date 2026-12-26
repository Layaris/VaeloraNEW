"""Strisce di una mossa con la figura a capsule: un secondo di attesa invece di un minuto, e si vedono gomiti, polsi e lame.
   LAV=<cartella con scheletro.json, ual1.json, ual2.json> [VISTE=davanti,tre4,lato,fianco,dietro (fianco: guarda verso destra)] python striscia.py pugnali uscita.jpg attacco1:10 cammina:8:<fino a, s>:<da, s>
   arancio = destra, azzurro = sinistra, punto rosso = petto; le strisce chiare sono i tagli."""
import sys, os, math
D=os.environ.get('LAV','.')+'/'; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib, numpy as np
from PIL import Image, ImageDraw
import movimenti as mv
from mosse import leggi
sk=leggi(D+'scheletro.json'); mv.SK=sk; mv.DATI=D; q=importlib.import_module(sys.argv[1]); sk.elsa,sk.lama,sk.coppia=q.ELSA,q.LAMA,getattr(q,'COPPIA',None); sk.coppia_r=getattr(q,'COPPIA_R',1); sk.arriva,sk.molla=getattr(q,'ARRIVA',(.04,.86)); sk.vuota=getattr(q,'VUOTA',False); sk.tira=getattr(q,'TIRA',False)
SEG=[('pelvis','spine_02',.13,'b'),('spine_02','spine_03',.14,'b'),('spine_03','neck_01',.13,'b'),('neck_01','head',.055,'p'),
 *[(a+s,b+s,r,c+s) for s in('_l','_r') for a,b,r,c in(('upperarm','lowerarm',.05,'a'),('lowerarm','hand',.04,'a'),('thigh','calf',.085,'g'),('calf','foot',.058,'g'),('foot','ball',.045,'s'))]]
COL=dict(b=(120,128,140),p=(225,190,160),a_l=(80,150,220),a_r=(230,130,70),g_l=(70,95,140),g_r=(150,95,65),s_l=(40,55,90),s_r=(95,55,35))
V3=dict(davanti=0,tre4=38,lato=90,fianco=270,dietro=180,tre4d=215); W,H,K=int(os.environ.get('W',250)),int(os.environ.get('H',270)),int(os.environ.get('K',112)); SEGUE=os.environ.get('SEGUE','1')=='1'
def quadro(P,strada,vista,scie,txt):
    im=Image.new('RGB',(W,H),(226,228,224)); d=ImageDraw.Draw(im); a=math.radians(V3[vista]); c,s=math.cos(a),math.sin(a); el=.17
    def pr(p): x=p[0]; y=p[1]+(strada if SEGUE else 0); X=c*x+s*y; Y=-s*x+c*y; return W/2+X*K, H-34-(p[2]*math.cos(el)+Y*math.sin(el)*0+ -Y*-el)*K, -Y
    gy=H-34; d.rectangle([0,gy-8,W,H],fill=(205,208,200)); el=.12
    def pr(p): x=p[0]; y=p[1]+(strada if SEGUE else 0); X=c*x+s*y; Y=-s*x+c*y; return W/2+X*K, gy-p[2]*K-Y*el*K, -Y
    for k,L in scie.items():
        if len(L)>1:
            for i in range(len(L)-1): pts=[pr(z)[:2] for z in(L[i][0],L[i][1],L[i+1][1],L[i+1][0])]; d.polygon(pts,fill=(150,225,205) if k=='r' else (170,200,245))
    prim=[]
    for a_,b_,r,col in SEG:
        A,B=P[a_],P[b_]; n=6
        for i in range(n+1): p=A+(B-A)*i/n; x,y,z=pr(p); prim.append((z,x,y,r*K,COL[col]))
    h=P['head']+np.array(P['_su'])*.10; x,y,z=pr(h); prim.append((z,x,y,.105*K,COL['p'])); f=h+np.array(P['_fr'])*.10; x,y,z=pr(f); prim.append((z,x,y,.03*K,(120,60,50)))
    fp=P['spine_03']+np.array(P['_pf'])*.13; x,y,z=pr(fp); prim.append((z,x,y,.05*K,(200,40,40)))
    for k,col in(('r',(250,250,250)),('l',(250,250,250))):
        g,b=P['lama_'+k]
        for i in range(12): p=g+b*(i/11*.36); x,y,z=pr(p); prim.append((z,x,y,1.6 if i else 4,(20,20,20)))
    zz=[p[0] for p in prim]; lo,hi=min(zz),max(zz)
    for z,x,y,r,col in sorted(prim,key=lambda p:p[0]): t=.72+.28*(z-lo)/(hi-lo+1e-6); C=tuple(int(v*t) for v in col); d.ellipse([x-r,y-r,x+r,y+r],fill=C)
    d.text((4,3),txt,fill=(20,20,20)); return im
righe=[]; mosse={m.nome:m for m in q.tutte()}; seg=getattr(q,'COPPIA',1) or 1
for voce in sys.argv[3:]:
    n,*r=voce.split(':'); quanti=int(r[0]) if r else 10; m=mosse[n]; m.campiona(sk); W_,B_=m._ultimo if hasattr(m,'_ultimo') else m.campiona(sk); st=np.interp(np.arange(m.n)/m.fps,np.arange(len(m.strada))/240,m.strada)
    fino=float(r[1]) if len(r)>1 else (m.durata if m.ciclo else m.durata+m.coda*.5); da=float(r[2]) if len(r)>2 else 0; T=[da+(fino-da)*i/quanti if m.ciclo else da+(fino-da)*i/(quanti-1) for i in range(quanti)]
    lame={}
    def quadropose(i):
        P=dict(m.info[i]['P']); D_=W_[i]; P['_su']=D_['head']@np.array([0,0,1.]); P['_fr']=D_['head']@np.array([0,-1.,0]); P['_pf']=D_['spine_03']@np.array([0,-1.,0]); [P.__setitem__('ball'+k,P['foot'+k]+D_['foot'+k]@np.array([0,-.15,-.055])) for k in('_l','_r')]
        for k,sg in(('r',sk.coppia_r),('l',seg)): R=D_['presa_'+k]; P['lama_'+k]=(P['presa_'+k],(R@sk.mano[k][0])*sg)
        return P
    for v in os.environ.get('VISTE','tre4').split(','):
        ims=[]
        for t in T:
            i=min(m.n-1,int(round(t*m.fps))); sc={}
            for k in 'rl':
                L=[]
                for a,b in (getattr(m,'tagli',None) or {}).get(k,()):
                    for j in range(max(0,i-6),i+1):
                        if a*m.durata<=j/m.fps<=b*m.durata: P=quadropose(j); g,bb=P['lama_'+k]; L.append((g+bb*.12-np.array([0,0,0]),g+bb*.36))
                sc[k]=L
            u=t/m.durata; ims.append(quadro(quadropose(i),0 if SEGUE else 0,v,sc,f'{n} {v} {t:.2f}s u{u:.2f}'))
        righe.append(ims)
c=max(len(r) for r in righe); T=Image.new('RGB',(c*(W+3),len(righe)*(H+3)),(255,255,255))
for y,r in enumerate(righe):
    for x,i in enumerate(r): T.paste(i,(x*(W+3),y*(H+3)))
T.save(sys.argv[2],quality=90); print(T.size)
