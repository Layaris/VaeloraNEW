# vedi.py albero.glb (non compresso, uscita di ricetta_natura.py) albero_a uscita.jpg [foglie_bc.png]: l'albero a 5, 20 e 60 metri da due lati, disegnato a punti in un attimo, e quanto cielo resta dentro la sagoma
import sys,json,struct,numpy as np
from PIL import Image
b=open(sys.argv[1],'rb').read(); n=struct.unpack('<I',b[12:16])[0]; J=json.loads(b[20:20+n]); B=b[28+n:]
CT={5126:'f4',5123:'u2',5125:'u4',5121:'u1',5122:'i2',5120:'i1'}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def acc(i):
    a=J['accessors'][i]; v=J['bufferViews'][a['bufferView']]; c=NC[a['type']]; d=np.dtype(CT[a['componentType']]); o=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride',0) or d.itemsize*c
    x=np.lib.stride_tricks.as_strided(np.frombuffer(B,d,offset=o,count=(st*(a['count']-1))//d.itemsize+c),(a['count'],c),(st,d.itemsize)).astype('f8')
    return x/np.iinfo(d).max if a.get('normalized') else x
P={}
for no in J['nodes']:
    if 'mesh' in no: P[no['name']]=J['meshes'][no['mesh']]['primitives'][0]
alfa=np.asarray(Image.open(sys.argv[4] if len(sys.argv)>4 else "foglie_bc.png").convert("RGBA"))[...,3]
def punti(n,k):
    p=P[n]; A=p['attributes']; X=acc(A['POSITION']); N=acc(A['NORMAL']); C=acc(A['COLOR_0']) if 'COLOR_0' in A else np.ones((len(X),4)); I=acc(p['indices']).astype(int).reshape(-1,3); T=X[I]; r=np.random.default_rng(1)
    ar=np.linalg.norm(np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]),axis=1)/2; m=np.maximum(1,(ar*k).astype(int)); j=np.repeat(np.arange(len(I)),m); u=r.random((len(j),2)); f=u.sum(1)>1; u[f]=1-u[f]; w=np.stack([1-u.sum(1),u[:,0],u[:,1]],1)[...,None]
    q=(X[I][j]*w).sum(1); nn=(N[I][j]*w).sum(1); c=(C[I][j]*w).sum(1); uv=None
    if 'foglie' in n:
        U=acc(A['TEXCOORD_0']); uv=(U[I][j]*w).sum(1); uv=uv*(32 if uv.max()<.2 else 1); h=alfa.shape[0]; a=alfa[np.clip((uv[:,1]*h).astype(int),0,h-1),np.clip((uv[:,0]*h).astype(int),0,h-1)]>107; q,nn,c=q[a],nn[a],c[a]
    return q,nn,c
S=np.array([.5,.62,.6]); S/=np.linalg.norm(S)
def vista(nome,liv,d,yc,yt,fov,ang,W=520,creta=False):
    im=np.full((W,W,3),(.36,.55,.85)); z=np.full((W,W),1e9); suf='_l%d'%liv if liv else ''; e=np.array([np.sin(ang)*d,yc,np.cos(ang)*d]); f=np.array([0,yt,0])-e; f/=np.linalg.norm(f); s=np.cross(f,[0,1,0]); s/=np.linalg.norm(s); u=np.cross(s,f); F=W/2/np.tan(np.radians(fov/2)); fog=np.zeros((W,W),bool)
    for pz,k in(('_legno',(F/d)**2*1.2),('_foglie',(F/d)**2*(1.6 if d>10 else .8))):
        q,n,c=punti(nome+pz+suf,k); q=q*1.3; v=q-e; D=v@f; ok=D>.3; v,D,n,c=v[ok],D[ok],n[ok],c[ok]; x=(W/2+v@s/D*F).astype(int); y=(W/2-v@u/D*F).astype(int); ok=(x>=0)&(x<W)&(y>=0)&(y<W); x,y,D,n,c=x[ok],y[ok],D[ok],n[ok],c[ok]; l=n@S/np.maximum(np.linalg.norm(n,axis=1),.01); t=np.clip(l*.5+.5,0,1)
        col=(np.array([.62,.58,.54]) if creta else (np.array([.34,.42,.12]) if 'fog' in pz else np.array([.36,.27,.18])))*((.25+.95*t)*(.3+.7*c[:,0]))[:,None]*1.35; o=np.argsort(-D); x,y,D,col=x[o],y[o],D[o],col[o]; g=D<z[y,x]+1e-9; x,y,D,col=x[g],y[g],D[g],col[g]; z[y,x]=D; im[y,x]=col; fog[y,x]=True
    return (np.clip(im,0,1)**.8*255).astype('uint8'),fog
from scipy import ndimage as nd
if __name__=='__main__':
    n=sys.argv[2]; gig='gigante' in n; k=2.0 if gig else 1; R=[]
    for ang in(.6,2.3):
        r=[]
        for liv,d,yc,yt,fov in((0,5*k,1.6,7.2*k,62),(0,20*k,1.8,6.6*k,42),(2,60*k,3,6.8*k,15)):
            im,m=vista(n,liv,d,yc,yt,fov,ang); r.append(im)
            if d>=20*k: c=m.copy(); c[int(520*.66):]=0; pieno=nd.binary_closing(np.pad(c,60),nd.generate_binary_structure(2,1),iterations=34)[60:-60,60:-60]|c; pieno=nd.binary_fill_holes(pieno); print(n,'liv',liv,'lato %.1f'%ang,'cielo dentro la sagoma: %.0f%%'%(100*(1-c[pieno].mean())))
        R.append(np.hstack(r))
    Image.fromarray(np.vstack(R)).save(sys.argv[3],quality=90)
