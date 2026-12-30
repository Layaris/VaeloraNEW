import json,base64,numpy as np
from PIL import Image
o=json.loads(json.loads(open('isola.json').read()))
for k in('col','alfa'): open(f'isola_{k}.png','wb').write(base64.b64decode(o[k].split(',')[1]))
def allarga(c,a):  # il colore si allarga dove non c'è niente: niente orli neri nelle versioni piccole
    c=c.astype(float)/255; a=a.astype(float)/255; v=c*a[...,None]; p=a.copy(); r=c.copy()
    for k in range(40):
        from numpy import roll
        s=sum(np.roll(np.pad(v,((1,1),(1,1),(0,0)),'edge'),d,ax) for d,ax in((1,0),(-1,0),(1,1),(-1,1)))[1:-1,1:-1]; w=sum(np.roll(np.pad(p,1,'edge'),d,ax) for d,ax in((1,0),(-1,0),(1,1),(-1,1)))[1:-1,1:-1]
        vuoto=(p<.01)&(w>.01); v[vuoto]=(s/np.maximum(w,1e-6)[...,None])[vuoto]; r[vuoto]=v[vuoto]; p[vuoto]=1
    return r
L=lambda f,m:np.asarray(Image.open(f).convert(m))
pc=allarga(L('sponda_col.png','RGB'),L('sponda_alfa.png','L')); pa=L('sponda_alfa.png','L')/255.
ic=allarga(L('isola_col.png','RGB'),L('isola_alfa.png','L')); ia=L('isola_alfa.png','L')/255.
def giro(x,n): # 1024 colonne -> n con 4 di margine che ricominciano
    im=[Image.fromarray((x[...,k]*255).astype('uint8')).resize((n-8,128),Image.LANCZOS) for k in range(x.shape[2])]; y=np.stack([np.asarray(i) for i in im],-1); return np.concatenate([y[:,-4:],y,y[:,:4]],1)
P=giro(np.dstack([pc,pa]),960); I=(np.dstack([ic,ia])*255).astype('uint8'); T=np.concatenate([P,I],1); Image.fromarray(T,'RGBA').save('sponda_lago.png'); print(T.shape)
z=Image.new('RGBA',(1024,128),(120,160,220,255)); z.alpha_composite(Image.fromarray(T,'RGBA')); z.convert('RGB').crop((512,0,1024,128)).resize((1536,384)).save('z.jpg')
