"""Dipinge la carta della Valle di Lumeria, senza scritte: i nomi li mette l'interfaccia. Nord in alto, 1536 punti per 1024 metri (0,6667 m a punto), il centro del mondo (0, 0) è il centro dell'immagine.
Uso: node mappa_dati.mjs cartella && python mappa_valle.py cartella uscita.webp"""
import sys, json, numpy as np; from PIL import Image, ImageDraw, ImageFilter
D, USCITA = sys.argv[1:3]; S = int(__import__("os").environ.get("SCALA", 2)); N = 1024; K = 1.5*S; L = int(N*K); r = np.random.default_rng(4)
a = np.fromfile(f'{D}/valle.f32', 'f4').reshape(N, N, 5); J = json.load(open(f'{D}/valle.json')); X, Z = np.meshgrid(np.arange(N)-511.5, np.arange(N)-511.5)
su = lambda x, m=3: np.asarray(Image.fromarray(x.astype('f4')).resize((L, L), m)); sm = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1)); P = lambda x, z: ((x+512)*K, (z+512)*K)
def nuvole(passo, seme): q = np.random.default_rng(seme).random((L//passo+3,)*2).astype('f4'); return np.asarray(Image.fromarray(q).resize((L, L), 3))
def sfuma(x, q): t = np.arange(-3*q, 3*q+1); g = np.exp(-t*t/(2*q*q)); g /= g.sum(); y = np.pad(x, 3*q, mode='edge'); y = np.apply_along_axis(np.convolve, 0, y, g, 'valid'); return np.apply_along_axis(np.convolve, 1, y, g, 'valid')
# il bordo delle terre: niente riquadri. La distanza dalla parete si ammorbidisce, ondeggia, e i sassi del bordo si spostano sul bordo nuovo
from scipy.ndimage import distance_transform_edt as lontano
o1 = np.asarray(Image.fromarray(np.random.default_rng(31).random((22, 22)).astype('f4')).resize((N, N), 3)); R = 24; d0 = a[..., 1]+(o1-.5)*8; cuore = lontano(d0 > 0) > R; D1 = R-lontano(~cuore)+np.where(cuore, lontano(cuore), 0); resto = (d0 > 0) & (lontano(~cuore) > R*1.7); D1 = np.where(resto, np.maximum(D1, d0), D1); D1 = sfuma(np.clip(D1, -30, 60), 3); DZ, DX = np.gradient(D1)
vic = np.exp(-(D1/15)**2); a[..., 0] = a[..., 0]*(1-vic)+sfuma(a[..., 0], 9)*vic; a[..., 3] = np.where(D1 < 14, a[..., 3]*(1-vic)+.86*vic, a[..., 3]); a[..., 1] = D1
for b in J['b']:
    for _ in range(3): i, j = int(np.clip(b[0]+512, 0, N-1)), int(np.clip(b[1]+512, 0, N-1)); gx, gz = DX[j, i], DZ[j, i]; q = gx*gx+gz*gz+.02; b[0] -= np.clip(D1[j, i]*gx/q, -9, 9); b[1] -= np.clip(D1[j, i]*gz/q, -9, 9)
    b[3] = -np.degrees(np.arctan2(-gx, gz))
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
# il ruscello: esce sottile dal piede della roccia, si allarga verso il Borgo e a est sfuma nell'erba bagnata
ru = [q for q in J['r'] if q[0] > -47]; k = len(ru); FINE = ru[-1][0]
def striscia(g, alfa):
    M = Image.new('L', (L, L)); t = ImageDraw.Draw(M)
    for i, (x, z) in enumerate(ru): px, pz = P(x, z); w = min(1, (i+6)/60)**.7; h = (.8+2.3*w*(1-.55*sm(k*.72, k, i))+g*.55)*K; t.ellipse([px-h, pz-h, px+h, pz+h], fill=255)
    f = np.asarray(M, float)/255*(1-sm(FINE-34, FINE-3, (np.arange(L)+.5)/K-512+(n3-.5)*16)); return (f*alfa)[..., None]
A = np.asarray(I, float); umido = np.exp(-(((np.arange(L)+.5)/K-512-FINE+14)/17)**2-(((np.arange(L)+.5)/K-512-ru[-1][1])[:, None]/7)**2)[..., None]
A = mix(A, C(74, 96, 58), umido*.6); A = mix(A, C(*ink), striscia(1.5, .6)); A = mix(A, C(100, 148, 152)*(.94+.12*n2[..., None]), striscia(0, 1)); I = Image.fromarray(np.clip(A, 0, 255).astype('u1')); T = ImageDraw.Draw(I, 'RGBA')
for _ in range(26):                                                                        # canne dove l'acqua si perde
    x, z = FINE-13+r.normal(0, 9), ru[-1][1]+r.normal(0, 3.2); px, pz = P(x, z)
    for u in (-1, 0, 1): T.line([px, pz, px+u*.9*K, pz-2.3*K], fill=(58, 66, 34, 210), width=S)
for x, z, h, v in J['u']:                                                                  # tumuli: tondi con l'ombra a sud-est
    px, pz = P(x, z); h *= K
    for t in np.linspace(1, .1, 14): j = int(30*(1-t)); T.ellipse([px-h*t-h*.10*(1-t), pz-h*t-h*.16*(1-t), px+h*t-h*.10*(1-t), pz+h*t-h*.16*(1-t)], fill=(104+int(j*2.2), 102+int(j*2.1), 66+int(j*2), 120))
    T.arc([px-h, pz-h, px+h, pz+h], -30, 130, fill=ink+(170,), width=3*S)
def cresta_rocce():                                                                        # il bordo: una vena di roccia sola che si gonfia, si assottiglia, si spezza, e sparisce dove ci sono già le montagne
    q = np.random.default_rng(21); lista = []
    for x, z, s, g, c in J['b']:
        v = np.clip((n1[int(np.clip((z+512)*K, 0, L-1)), int(np.clip((x+512)*K, 0, L-1))]*.45+n2[int(np.clip((z+512)*K, 0, L-1)), int(np.clip((x+512)*K, 0, L-1))]*.55-.36)/.30, 0, 1)
        for a, b, h in J['g']:
            if h > 12: v *= sm(h*.95+2, h*1.25+12, np.hypot(a-x, b-z+h*.25))
        if v < .05:
            if q.random() < .30: lista.append((x+q.normal(0, 2.4), z+q.normal(0, 2.4), q.uniform(.7, 1.3), q.uniform(.6, 1.1), q.uniform(0, 3), c, 1))
            continue
        a0 = np.radians(-g); co, se = np.cos(a0), np.sin(a0)
        for _ in range(3): u, w = q.uniform(-5, 5)*s, q.normal(0, .9); lista.append((x+co*u-se*w, z+se*u+co*w, q.uniform(1.8, 5.2)*(.45+.55*v), q.uniform(1.1, 2.9)*(.35+.65*v), a0+q.normal(0, .35), c, v))
    sag = [[(x+np.cos(g)*lu*np.cos(t)*k-np.sin(g)*la*np.sin(t)*k, z+np.sin(g)*lu*np.cos(t)*k+np.cos(g)*la*np.sin(t)*k) for t, k in zip(np.linspace(0, 5.5, 8), q.uniform(.72, 1.12, 8))] for x, z, lu, la, g, c, v in lista]
    alto = lambda f, o, gr: [((sum(p[0] for p in f)/8*(1-gr)+p[0]*gr+512+o[0])*K, (sum(p[1] for p in f)/8*(1-gr)+p[1]*gr+512+o[1])*K) for p in f]
    for f in sag: T.polygon(alto(f, (1.1, 1.5), 1.08), fill=(26, 18, 10, 60))
    for f in sag: T.line(alto(f, (0, 0), 1)+alto(f, (0, 0), 1)[:1], fill=ink+(230,), width=3*S)
    for f, l in zip(sag, lista): j = int(q.integers(-7, 7)); T.polygon(alto(f, (0, 0), 1), fill=((84+j, 68+j, 60+j) if l[5] == 2 else (122+j, 115+j, 97+j))+(255,))
    for f, l in zip(sag, lista): j = int(q.integers(-12, 12)); T.polygon(alto(f, (-.35, -.5), .62), fill=((108+j, 88+j, 76+j) if l[5] == 2 else (166+j, 158+j, 136+j))+(255,))
    for f, l in zip(sag, lista):
        if l[6] > .5 and q.random() < .35: a, b = alto(f, (0, 0), .8)[int(q.integers(0, 8))], alto(f, (0, 0), .1)[0]; T.line([a, b], fill=ink+(120,), width=S)
cresta_rocce()
def pinetto(px, pz, q): T.polygon([(px-q*.5, pz), (px, pz-q*1.7), (px+q*.5, pz)], fill=(52, 70, 44, 255), outline=ink+(150,)); T.polygon([(px-q*.5, pz), (px, pz-q*1.7), (px-q*.02, pz-q*.1)], fill=(84, 104, 58, 255))
def cono(x, z, h, c, alto=1.7):                                                            # guglia disegnata a mano: fianchi rotti a gradini, cresta storta, tratteggio in ombra
    px, pz = P(x, z); h *= K*.92; q = np.random.default_rng(int(abs(x*31+z*17))+3); n = 6 if h > 14*S else 3; H = h*alto; w = h*.92
    def fianco(v): t = np.linspace(0, 1, n+1); l = (1-t)**1.12*w; l[1:-1] *= q.uniform(.80, 1.16, n-1); return [(px+v*a+h*.10*b, pz+h*.32*(1-b)-H*b) for a, b in zip(l, t)]
    sx, dx = fianco(-1), fianco(1); cresta = [(px+h*(.16+.10*q.uniform(-1, 1))*(1-b)+h*.10*b, pz+h*.48*(1-b)-H*b) for b in np.linspace(0, 1, n+1)]; faccia(sx, dx, cresta, h, c, q)
def faccia(sx, dx, cresta, h, c, q):                                                       # un monte: fianco in luce, fianco in ombra, cenge, tratteggio, contorno
    n = len(sx)-1; ch = tuple(min(255, v+26) for v in c); sc = tuple(int(v*.62) for v in c); T.polygon(sx+cresta[::-1], fill=ch+(255,)); T.polygon(dx+cresta[::-1], fill=sc+(255,))
    if n > 3:
        for k in range(1, n): a, b = np.array(sx[k]), np.array(cresta[k]); u = q.uniform(.25, .6); T.polygon([tuple(a), tuple(a+(b-a)*u), tuple(a+(b-a)*u*.7+[0, h*.22])], fill=c+(255,))   # cenge
        for k in np.linspace(.08, .8, int(h/S/2.2)): a = np.array([np.interp(k, np.linspace(0, 1, n+1), [p[m] for p in cresta]) for m in (0, 1)]); b = np.array([np.interp(k, np.linspace(0, 1, n+1), [p[m] for p in dx]) for m in (0, 1)]); T.line([tuple(a+(b-a)*.12), tuple(a+(b-a)*q.uniform(.45, .85)+[0, h*.05])], fill=ink+(85,), width=S)
        T.line([tuple(v) for v in cresta], fill=ink+(90,), width=S)
    T.line(sx+dx[::-1], fill=ink+(220,), width=S+1, joint='curve')
def pannello(w, h, seme, passo):                                                          # rumore morbido grande come il monte
    g = np.random.default_rng(seme).random((h//passo+3, w//passo+3)).astype('f4'); return np.asarray(Image.fromarray(g).resize((w, h), 3))
def monte_a_mano(x, z, h, c):                                                              # un monte dipinto: cime tonde, luce calda da sinistra, il piede che sfuma nella terra
    M = lambda A_, B_, t: mix(A_, B_, t[..., None]); px, pz = P(x, z); q = np.random.default_rng(int(abs(x*31+z*17))+3); g = h*K; w, H = int(g*2.7), int(g*q.uniform(1.25, 1.6)); u, v = np.meshgrid(np.linspace(-1, 1, w), np.linspace(1, 0, H)); se = int(abs(x*7+z*13)); n1_, n2_ = pannello(w, H, se, max(4, H//5)), pannello(w, H, se+1, max(3, H//14))
    cime = [(q.uniform(-.12, .12), 1., q.uniform(.62, .78))]+[(q.uniform(.28, .62)*l, q.uniform(.48, .74), q.uniform(.40, .52)) for l in ((-1, 1) if h > 24 else ((1,) if q.random() < .5 else (-1,)))]     # centro, altezza, larghezza
    U = u+(n1_-.5)*.16*(1-v)+(n2_-.5)*.05; T_ = [a*np.clip(1-(np.abs(U-o)/l)**1.35, 0, 1)**1.12 for o, a, l in cime]; q0 = np.argmax(np.stack(T_), 0); alto = np.max(np.stack(T_), 0)*(1-.05*n2_)
    dentro = sm(-.012, .012, alto-v); o = np.array([m[0] for m in cime])[q0]; a_ = np.array([m[1] for m in cime])[q0]; piega = o+.22*(1-v/a_)*(.4+1.2*(n1_-.5))+.05*np.sin(v*17+se); ombra = sm(-.05, .07, U-piega); costa = np.abs(((U-o)*3.1+n1_*1.3+v*.9) % 1-.5)*2
    luce, buio, prato_ = C(184, 164, 124), C(110, 91, 72), C(116, 122, 70); col = M(M(luce, buio, ombra), C(146, 121, 91), sm(.55, .95, costa)*.42*(1-.3*ombra)); col = col*(.86+.20*n2_+.12*v)[..., None]; col = M(col, C(214, 194, 156), sm(.05, .0, np.abs(U-piega))*sm(.25, .8, v/a_)*.55); col = M(col, prato_*(.8+.3*n2_)[..., None], sm(.46, .10, v+.22*(n1_-.5))*.85)
    orlo = sm(.030, .0, np.abs(alto-v))*sm(.20, .5, v); col = M(col, C(62, 46, 34), orlo*.72); al = dentro*sm(.0, .30, v+.10*(n2_-.5)); T2 = Image.fromarray(np.dstack([np.clip(col, 0, 255), al*255]).astype('u1'), 'RGBA')
    I.paste(T2, (int(px-w/2), int(pz+g*.34-H)), T2)
    for _ in range(int(2+h/9)): t = q.uniform(-1, 1); pinetto(px+t*g*.92, pz+g*(.36-.16*abs(t))+q.uniform(-.05, .05)*g, (3.4+q.uniform(0, 1.8))*K)
def diradati(G):                                                                           # meno punte: chi sta addosso a un monte più grande non si disegna
    su = []
    for x, z, h in sorted(G, key=lambda m: -m[2]):
        if h > 12 and all((x-a)**2+((z-b)*1.25)**2 > (.78*k)**2 for a, b, k in su): su.append((x, z, h))
    return su
def albero(x, z, s, c):
    px, pz = P(x, z); q = 2.3*s**.8*K*.8; col = [(100, 116, 54), (48, 72, 50), (120, 98, 58), (118, 116, 82)][c]; j = int(r.integers(-9, 9)); col = tuple(v+j for v in col); T.ellipse([px-q+2*S, pz-q+3*S, px+q+2*S, pz+q+3*S], fill=(30, 22, 12, 70))
    if c == 1: T.polygon([(px-q*.95, pz+q*.7), (px, pz-q*1.5), (px+q*.95, pz+q*.7)], fill=col+(255,)); T.polygon([(px-q*.95, pz+q*.7), (px, pz-q*1.5), (px-q*.1, pz+q*.6)], fill=tuple(v+20 for v in col)+(255,)); T.line([(px-q*.95, pz+q*.7), (px, pz-q*1.5), (px+q*.95, pz+q*.7)], fill=ink+(130,), width=S)
    else: T.ellipse([px-q, pz-q, px+q, pz+q], fill=col+(255,), outline=ink+(120,), width=max(1, S//2)); T.ellipse([px-q*.7, pz-q*.75, px+q*.15, pz+q*.1], fill=tuple(v+26 for v in col)+(170,))
cose = [(t[1], albero, t) for t in J['t']]+[(z, monte_a_mano, (x, z, h, (136, 130, 108))) for x, z, h in diradati(J['g'])]
for x, z, n, s, g in J['m']:
    if n == 'guglia_nera': cose.append((z, cono, (x, z, 2.6*s, (74, 58, 52), 2.4)))
    elif n == 'cedro_nero': cose.append((z, albero, (x, z, 1.5+3*s, 1)))
    elif n.startswith('monolite'): cose.append((z, cono, (x, z, 1.7*s**.5, (140, 136, 122), 2.2)))
    elif n in ('tenda', 'torre'): cose.append((z, cono, (x, z, 3.4, (168, 122, 74), 1.1)))
    elif n == 'porta_cripta': cose.append((z, lambda x, z: (T.rectangle([P(x, z)[0]-8.5*K, P(x, z)[1]-9.5*K, P(x, z)[0]+8.5*K, P(x, z)[1]+3*K], fill=(178, 158, 136, 255), outline=ink+(255,), width=S+1), T.rectangle([P(x, z)[0]-3.8*K, P(x, z)[1]-6*K, P(x, z)[0]+3.8*K, P(x, z)[1]+3*K], fill=(34, 26, 22, 255))), (x, z)))
def casa(x, z, g):
    px, pz = P(x, z); a0 = np.radians(-g); co, se = np.cos(a0), np.sin(a0); G = lambda u, w: (px+(co*u-se*w)*K, pz+(se*u+co*w)*K); T.polygon([G(-6, -4.6), G(6, -4.6), G(6, 0), G(-6, 0)], fill=(104, 92, 92, 255)); T.polygon([G(-6, 0), G(6, 0), G(6, 4.6), G(-6, 4.6)], fill=(70, 60, 64, 255)); T.line([G(-6, -4.6), G(6, -4.6), G(6, 4.6), G(-6, 4.6), G(-6, -4.6)], fill=ink+(255,), width=S+1); T.line([G(-6, 0), G(6, 0)], fill=(188, 150, 78, 255), width=S)
def sorgente(x, z):                                                                        # la bocca scura nella roccia da cui esce l'acqua
    px, pz = P(x, z)
    for u, v, h in ((-3.6, .6, 2.2), (-2.6, -2.4, 2.4), (.2, -3.8, 2.6), (2.8, -2.6, 2.1)): T.ellipse([px+(u-h)*K, pz+(v-h*.8)*K, px+(u+h)*K, pz+(v+h*.8)*K], fill=(150, 142, 120, 255), outline=ink+(220,), width=S)
    T.ellipse([px-2.4*K, pz-2.4*K, px+2.2*K, pz+1.4*K], fill=(26, 24, 24, 255)); T.ellipse([px-1.4*K, pz-.6*K, px+2.6*K, pz+1.6*K], fill=(100, 148, 152, 255))
cose.append((-60, sorgente, tuple(ru[0])))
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
# il Borgo più nitido, per quando si ingrandisce la carta: 256 m di lato attorno a (0,-10), al doppio della definizione
if S > 1: a, b = int(384*K), int(374*K); m = int(256*K); I.crop((a, b, a+m, b+m)).save(USCITA.replace('valle', 'borgo'), quality=82, method=6); print('borgo', m)
