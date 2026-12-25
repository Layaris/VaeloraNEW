"""Dipinge la carta della Valle di Lumeria, senza scritte: i nomi li mette l'interfaccia. Nord in alto, 1536 punti per 1024 metri (0,6667 m a punto), il centro del mondo (0, 0) è il centro dell'immagine.
Uso: node mappa_dati.mjs cartella && python mappa_valle.py cartella uscita.webp"""
import sys, json, numpy as np; from PIL import Image, ImageDraw, ImageFilter
D, USCITA = sys.argv[1:3]; S = 2; N = 1024; K = 1.5*S; L = int(N*K); r = np.random.default_rng(4)
a = np.fromfile(f'{D}/valle.f32', 'f4').reshape(N, N, 5); J = json.load(open(f'{D}/valle.json')); X, Z = np.meshgrid(np.arange(N)-511.5, np.arange(N)-511.5)
su = lambda x, m=3: np.asarray(Image.fromarray(x.astype('f4')).resize((L, L), m)); sm = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1)); P = lambda x, z: ((x+512)*K, (z+512)*K)
def nuvole(passo, seme): q = np.random.default_rng(seme).random((L//passo+3,)*2).astype('f4'); return np.asarray(Image.fromarray(q).resize((L, L), 3))
def zona(*id):
    w = np.zeros((N, N))
    for z in J['zone']:
        if z['id'] in id: w = np.maximum(w, 1-sm(-26, 16, np.hypot(X-z['x'], Z-z['z'])-z['raggio']))
    return su(w)[..., None]
C = lambda *c: np.array(c, float); mix = lambda a, b, t: a*(1-t)+b*t
H, d, st, erba, lago = (su(a[..., k]) for k in range(5)); n1, n2, n3 = nuvole(180, 1), nuvole(40, 2), nuvole(9, 3); fuori = sm(-.5, 2.5, d)[..., None]
ce, tu, br = zona('cedrombra'), zona('tumuli', 'cripta'), zona('braci'); m = (n1*.6+n2*.4)[..., None]; e = np.clip(erba, 0, 1)[..., None]
prato = mix(mix(C(158, 138, 92), C(172, 152, 104), m), mix(C(116, 128, 62), C(146, 148, 80), m), e); prato = mix(prato, mix(C(70, 72, 44), C(98, 88, 56), m), ce*.85); prato = mix(prato, mix(C(146, 140, 108), C(168, 160, 126), m), tu*.9); prato = mix(prato, mix(C(74, 56, 48), C(104, 76, 60), m), br*.95)
monte = mix(mix(C(104, 104, 76), C(132, 126, 92), m), C(150, 142, 118), sm(60, 150, H)[..., None]); monte = mix(monte, C(112, 88, 72), br*.6); im = mix(prato, monte, fuori)
gx, gz = np.gradient(H, axis=1)*K, np.gradient(H, axis=0)*K; im = im*np.clip(1-(gx*.8+gz*.7)*.42, .55, 1.36)[..., None]
im = im*(1-.42*np.exp(-np.clip(d, 0, 99)/7)*(d > 0))[..., None]*(1-.20*np.exp(-np.clip(-d, 0, 99)/5)*(d <= 0))[..., None]   # inchiostro al piede delle pareti
def zolle(passo, seme):                                                                    # distanza dal bordo tra due zolle: le crepe sono bordi, mai linee di livello
    q = np.random.default_rng(seme); M = L//passo+3; o = q.random((M, M, 2)); yy, xx = np.mgrid[0:L, 0:L].astype('f4')/passo; xx = xx+(n3-.5)*.10; yy = yy+(n2-.5)*.10; ix, iy = xx.astype(int), yy.astype(int); f1 = np.full((L, L), 9., 'f4'); f2 = f1.copy()
    for j in (-1, 0, 1):
        for i in (-1, 0, 1): c = o[(iy+j) % M, (ix+i) % M]; e = np.hypot(ix+i+c[..., 0]-xx, iy+j+c[..., 1]-yy); f2 = np.where(e < f1, f1, np.minimum(f2, e)); f1 = np.minimum(f1, e)
    return f2-f1
cr = zolle(66, 7); viva = sm(.40, .62, n1); largo = .018+.05*n2*viva; im = im*(1-br*(1-fuori)*(.5*np.exp(-(cr/.05)**2))[..., None]); im = im+br*(1-fuori)*((np.exp(-(cr/largo)**2)+.22*np.exp(-(cr/.2)**2))*viva)[..., None]*C(190, 78, 12)
s = sm(.25, .65, st+(n3-.5)*.25)[..., None]; im = mix(im, mix(C(214, 188, 138), C(196, 168, 116), n2[..., None])*(1-.10*n3[..., None]), s*.92); bordo = np.exp(-((st-.28)/.10)**2)[..., None]; im = im*(1-.20*bordo)
q = sm(.6, -1.6, lago+(n3-.5)*1.2)*(np.hypot(*(np.meshgrid((np.arange(L)+.5)/K-512+418, (np.arange(L)+.5)/K-512+14))) > 14.5+3*(n2-.5))   # l'acqua
prof = sm(0, 26, -lago)[..., None]; im = mix(im, mix(C(122, 160, 154), C(52, 92, 112), prof)*(.94+.12*n2[..., None]), q[..., None]); im = im*(1-.30*np.exp(-((lago-.6)/1.3)**2)*(np.abs(lago) < 8))[..., None]
im = np.clip(im+r.normal(0, 2.5, (L, L))[..., None], 0, 255); I = Image.fromarray(im.astype('u1')); T = ImageDraw.Draw(I, 'RGBA'); ink = (44, 32, 22)
ru = J['r']; k = len(ru); W = [min(1, min(i, k-1-i)/70)**.7 for i in range(k)]   # il ruscello: nasce sottile da due sorgenti sui colli e si allarga verso il mezzo
for g, c in ((1.5, ink+(150,)), (0, (96, 142, 146, 255))):
    for (x, z), w in zip(ru, W): px, pz = P(x, z); h = (.5+2.5*w+g*.55)*K; T.ellipse([px-h, pz-h, px+h, pz+h], fill=c)
for x, z in (ru[0], ru[-1]):
    px, pz = P(x, z)
    for u, v, h in ((-3.4, -1.6, 2.2), (-1.2, -3.6, 2.6), (2.2, -2.8, 1.9), (3.2, .4, 1.5)): T.ellipse([px+(u-h)*K, pz+(v-h*.7)*K, px+(u+h)*K, pz+(v+h*.7)*K], fill=(134, 128, 112, 255), outline=ink+(210,), width=S)
    T.ellipse([px-2*K, pz-1.3*K, px+2*K, pz+1.5*K], fill=(140, 182, 180, 255), outline=ink+(150,), width=S)
for x, z, h, v in J['u']:                                                                  # tumuli: tondi con l'ombra a sud-est
    px, pz = P(x, z); h *= K
    for t in np.linspace(1, .1, 14): j = int(30*(1-t)); T.ellipse([px-h*t-h*.10*(1-t), pz-h*t-h*.16*(1-t), px+h*t-h*.10*(1-t), pz+h*t-h*.16*(1-t)], fill=(104+int(j*2.2), 102+int(j*2.1), 66+int(j*2), 120))
    T.arc([px-h, pz-h, px+h, pz+h], -30, 130, fill=ink+(170,), width=3*S)
for x, z, s, g, c in J['b']:                                                               # pareti: pezzi di roccia con il fronte segnato a inchiostro
    px, pz = P(x, z); q = 5.4*s*K; a0 = np.radians(-g); co, se = np.cos(a0), np.sin(a0); t = 2.4*s*K; f = [(px+co*u-se*w, pz+se*u+co*w) for u, w in ((-q, -t), (-q*.4, -t*1.5), (q*.5, -t*1.2), (q, -t), (q, t*.4), (q*.35, t), (-q*.45, t*.7), (-q, t*.5))]; j = int(r.integers(-9, 9)); T.polygon(f, fill=((96+j, 78+j, 68+j, 240) if c == 2 else (150+j, 142+j, 122+j, 240))); T.line(f[4:]+[f[0]], fill=ink+(190,), width=S)
def cono(x, z, h, c, alto=1.7):                                                            # guglia disegnata a mano: fianchi rotti a gradini, cresta storta, tratteggio in ombra
    px, pz = P(x, z); h *= K*.92; q = np.random.default_rng(int(abs(x*31+z*17))+3); n = 6 if h > 14*S else 3; H = h*alto; w = h*.92
    def fianco(v): t = np.linspace(0, 1, n+1); l = (1-t)**1.12*w; l[1:-1] *= q.uniform(.80, 1.16, n-1); return [(px+v*a+h*.10*b, pz+h*.32*(1-b)-H*b) for a, b in zip(l, t)]
    sx, dx = fianco(-1), fianco(1); cresta = [(px+h*(.16+.10*q.uniform(-1, 1))*(1-b)+h*.10*b, pz+h*.48*(1-b)-H*b) for b in np.linspace(0, 1, n+1)]; ch = tuple(min(255, v+26) for v in c); sc = tuple(int(v*.62) for v in c)
    T.polygon(sx+cresta[::-1], fill=ch+(255,)); T.polygon(dx+cresta[::-1], fill=sc+(255,))
    if n > 3:
        for k in range(1, n): a, b = np.array(sx[k]), np.array(cresta[k]); u = q.uniform(.25, .6); T.polygon([tuple(a), tuple(a+(b-a)*u), tuple(a+(b-a)*u*.7+[0, h*.22])], fill=c+(255,))   # cenge
        for k in np.linspace(.08, .8, int(h/S/2.2)): a = np.array([np.interp(k, np.linspace(0, 1, n+1), [p[m] for p in cresta]) for m in (0, 1)]); b = np.array([np.interp(k, np.linspace(0, 1, n+1), [p[m] for p in dx]) for m in (0, 1)]); T.line([tuple(a+(b-a)*.12), tuple(a+(b-a)*q.uniform(.45, .85)+[0, h*.05])], fill=ink+(85,), width=S)
        T.line([tuple(v) for v in cresta], fill=ink+(90,), width=S)
    T.line(sx+dx[::-1], fill=ink+(220,), width=S+1, joint='curve')
def albero(x, z, s, c):
    px, pz = P(x, z); q = 2.3*s**.8*K*.8; col = [(100, 116, 54), (48, 72, 50), (120, 98, 58), (118, 116, 82)][c]; j = int(r.integers(-9, 9)); col = tuple(v+j for v in col); T.ellipse([px-q+2*S, pz-q+3*S, px+q+2*S, pz+q+3*S], fill=(30, 22, 12, 70))
    if c == 1: T.polygon([(px-q*.95, pz+q*.7), (px, pz-q*1.5), (px+q*.95, pz+q*.7)], fill=col+(255,)); T.polygon([(px-q*.95, pz+q*.7), (px, pz-q*1.5), (px-q*.1, pz+q*.6)], fill=tuple(v+20 for v in col)+(255,)); T.line([(px-q*.95, pz+q*.7), (px, pz-q*1.5), (px+q*.95, pz+q*.7)], fill=ink+(130,), width=S)
    else: T.ellipse([px-q, pz-q, px+q, pz+q], fill=col+(255,), outline=ink+(120,), width=max(1, S//2)); T.ellipse([px-q*.7, pz-q*.75, px+q*.15, pz+q*.1], fill=tuple(v+26 for v in col)+(170,))
cose = [(t[1], albero, t) for t in J['t']]+[(z, cono, (x, z, h, (136, 130, 108))) for x, z, h in J['g'] if h > 12]
for x, z, n, s, g in J['m']:
    if n == 'guglia_nera': cose.append((z, cono, (x, z, 2.6*s, (74, 58, 52), 2.4)))
    elif n == 'cedro_nero': cose.append((z, albero, (x, z, 1.5+3*s, 1)))
    elif n.startswith('monolite'): cose.append((z, cono, (x, z, 1.7*s**.5, (140, 136, 122), 2.2)))
    elif n in ('tenda', 'torre'): cose.append((z, cono, (x, z, 3.4, (168, 122, 74), 1.1)))
    elif n == 'porta_cripta': cose.append((z, lambda x, z: (T.rectangle([P(x, z)[0]-8.5*K, P(x, z)[1]-9.5*K, P(x, z)[0]+8.5*K, P(x, z)[1]+3*K], fill=(178, 158, 136, 255), outline=ink+(255,), width=S+1), T.rectangle([P(x, z)[0]-3.8*K, P(x, z)[1]-6*K, P(x, z)[0]+3.8*K, P(x, z)[1]+3*K], fill=(34, 26, 22, 255))), (x, z)))
def casa(x, z, g):
    px, pz = P(x, z); a0 = np.radians(-g); co, se = np.cos(a0), np.sin(a0); G = lambda u, w: (px+(co*u-se*w)*K, pz+(se*u+co*w)*K); T.polygon([G(-6, -4.6), G(6, -4.6), G(6, 0), G(-6, 0)], fill=(104, 92, 92, 255)); T.polygon([G(-6, 0), G(6, 0), G(6, 4.6), G(-6, 4.6)], fill=(70, 60, 64, 255)); T.line([G(-6, -4.6), G(6, -4.6), G(6, 4.6), G(-6, 4.6), G(-6, -4.6)], fill=ink+(255,), width=S+1); T.line([G(-6, 0), G(6, 0)], fill=(188, 150, 78, 255), width=S)
cose += [(z, casa, (x, z, g)) for x, z, g in J['c']]
for _, f, q in sorted(cose, key=lambda c: c[0]): f(*q)
# carta: fibra, macchie d'umido, orlo bruno; poi la cornice scura con i filetti d'oro
A = np.asarray(I, float); lu = A.mean(-1, keepdims=True); A = mix(A, lu*C(1.06, .99, .84), .20); u = np.abs((np.arange(L)+.5)/L*2-1); UX, UZ = np.meshgrid(u, u); A *= (1-.34*sm(.70, 1.0, np.maximum(UX, UZ)+.05*(n2-.5)))[..., None]; A = A*(.93+.10*nuvole(3, 9)+.06*n1)[..., None]+C(8, 5, 0); I = Image.fromarray(np.clip(A, 0, 255).astype('u1')); T = ImageDraw.Draw(I, 'RGBA'); b = int(13*K); oro, scuro = (206, 164, 84, 255), (28, 20, 18, 255)
for k in range(b): T.rectangle([k, k, L-1-k, L-1-k], outline=tuple(int(v*(1+.5*np.sin(k/b*np.pi))) for v in scuro[:3])+(255,))
for k, w in ((3*K, S), (b-2*K, 2*S), (b+.2*K, S//2+1)): k = int(k); T.rectangle([k, k, L-1-k, L-1-k], outline=oro, width=w)
for sx in (0, 1):
    for sz in (0, 1):
        F = lambda x, z: (L-1-x if sx else x, L-1-z if sz else z); c = b*1.0; T.polygon([F(0, 0), F(c*2.1, 0), F(c*1.35, c*1.35), F(0, c*2.1)], fill=scuro); T.line([F(c*2.1, 0), F(c*1.35, c*1.35), F(0, c*2.1)], fill=oro, width=2*S)
        R = c*.42; o = F(c*.72, c*.72); T.polygon([(o[0], o[1]-R), (o[0]+R, o[1]), (o[0], o[1]+R), (o[0]-R, o[1])], outline=oro, fill=(74, 26, 24, 255), width=S)
I.resize((L//S, L//S), Image.LANCZOS).save(USCITA, quality=int(sys.argv[3]) if len(sys.argv) > 3 else 80, method=6); import os; print(USCITA, L//S, os.path.getsize(USCITA)//1024, 'KB')
