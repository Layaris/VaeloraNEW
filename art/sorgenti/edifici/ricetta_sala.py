"""Arredi della sala di una Compagnia: colonne laccate, mensole, travi dipinte, lanterne, paraventi, finestre a grata, trono scolpito, bronzi e cimeli, paglia, attrezzi.
   bash pesante.sh python3 art/sorgenti/edifici/ricetta_sala.py uscita.glb [nomi separati da virgola] [--foto=cartella]
   node art/sorgenti/comune/prepara_mondo.mjs glb uscita.glb apps/client/public/modelli/edifici/sala.glb
Ogni vertice porta la sua materia, senza immagini: colore RGB = radice del colore già scurito dall'ombra di contatto; A = specie/8 (0 lacca, 1 legno, 2 bronzo, 3 pietra, 4 paglia, 5 stoffa, 6 carta);
uv = (ruvidità, metallo 0..0,5 oppure luce propria 0,5..1). Legge apps/client/src/sala/laccato.ts. Assi come nel motore: X destra, Y alto, fronte +Z, metri."""
import sys, os
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'comune'))
from kit import Maglia, A3, unit, occlusione, esporta, pulisci

SPECIE = ['lacca', 'legno', 'bronzo', 'pietra', 'paglia', 'stoffa', 'carta']
def lin(h): c = np.array([int(h[i:i+2], 16) for i in (1, 3, 5)])/255; return np.where(c <= .04045, c/12.92, ((c+.055)/1.055)**2.4)
# nome: (colore, specie, ruvidità, metallo 0..1 oppure -luce propria 0..1)
MAT = dict(rosso=('#8f2015', 0, .30, 0), rosso_cupo=('#5e140f', 0, .36, 0), nero=('#1d1512', 0, .34, 0), verde=('#1f4a44', 0, .40, 0), legno=('#4a2c1a', 1, .62, 0), legno_chiaro=('#7a5230', 1, .66, 0), oro=('#c8923a', 2, .34, .92),
           bronzo=('#7d5c30', 2, .46, .85), bronzo_vecchio=('#5b5138', 2, .62, .62), ferro=('#5a5652', 2, .48, .85), pietra=('#7d766a', 3, .86, 0), pietra_scura=('#5a554d', 3, .88, 0), paglia=('#c29a50', 4, .92, 0), corda=('#6b4c2a', 5, .95, 0),
           seta=('#a3271b', 5, .74, 0), petrolio=('#1c4b55', 5, .80, 0), ocra=('#9c6a22', 5, .84, 0), carta_calda=('#e8c78e', 6, .92, -.30), carta_fredda=('#c9dcee', 6, .92, -.86), seta_accesa=('#c22a16', 6, .60, -.60), cuoio=('#4d2f1d', 5, .70, 0))

class Arredo(Maglia):
    """come la Maglia del Borgo, ma ogni pezzo ha una materia (m.di) invece di una trama"""
    def __init__(s, seme=1): super().__init__(seme); s.di = 'legno'; s.varia = .06
    def grezzo(s, P, uv, facce, strato, tinta=None, vento=0.):
        n0 = len(s.Q); super().grezzo(P, uv, facce, 'legno', .5, 0.); n = len(s.P[-1]); q = np.zeros((n, 7)); c, sp, ru, me = MAT[s.di]; q[:, :3] = lin(c)*(1+s.r.uniform(-s.varia, s.varia)); q[:, 3] = sp; q[:, 4] = ru; q[:, 5] = .5*me if me >= 0 else .5+.5*-me; s.Q[n0] = q
    def con(s, di): s.di = di; return s

def cotto(m, nome, ao=.7, campioni=40, minimo=.22, piega=34, suolo=True):
    import bpy
    P = np.vstack(m.P); Q = np.vstack(m.Q); F = np.vstack(m.F); chiave = np.hstack([np.round(P, 4), np.round(Q[:, 3:6], 2)]); _, uno, dove = np.unique(chiave, axis=0, return_index=True, return_inverse=True); dove = np.ravel(dove); tri = []
    for f in F:
        g = [dove[i] for i in f if i >= 0]; g = [g[i] for i in range(len(g)) if g[i] != g[(i+1) % len(g)]]
        if len(set(g)) >= 3: tri.append(g)
    me = bpy.data.meshes.new(nome); Pb = np.stack([P[:, 0], -P[:, 2], P[:, 1]], -1)[uno]; Q = Q[uno]; me.from_pydata(Pb.tolist(), [], [list(map(int, t)) for t in tri]); me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); me.update(); me.set_sharp_from_angle(angle=np.radians(piega))
    li = np.empty(len(me.loops), 'i4'); me.loops.foreach_get('vertex_index', li); uv = me.uv_layers.new(name='UVMap'); t = Q[li][:, 4:6].copy(); t[:, 1] = 1-t[:, 1]; uv.data.foreach_set('uv', t.astype('f4').ravel()); ob = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(ob)
    occ = np.clip(minimo+(1-minimo)*occlusione(ob, ao, campioni, suolo)**1.15, 0, 1); occ = np.where(Q[:, 5] > .5, .55+.45*occ, occ); c = me.color_attributes.new('_dati', 'FLOAT_COLOR', 'POINT'); buf = np.hstack([np.sqrt(np.clip(Q[:, :3]*occ[:, None], 0, 1)), (Q[:, 3:4]+.5)/8]); c.data.foreach_set('color', buf.astype('f4').ravel()); me.color_attributes.active_color = c
    print(nome, 'facce', len(tri), 'vertici', len(Pb), flush=True); return ob

# ------------------------------------------------------------------ attrezzi per scolpire
def curva(punti, n=8, chiusa=False):
    """linea morbida per i punti dati (Catmull-Rom)"""
    p = np.array(punti, float); k = len(p); r = []
    for i in range(k if chiusa else k-1):
        a, b, c, d = (p[(i+j) % k] if chiusa else p[min(max(i+j, 0), k-1)] for j in (-1, 0, 1, 2)); t = np.linspace(0, 1, n, endpoint=False)[:, None]; r.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t**2+(3*b-a-3*c+d)*t**3))
    return np.vstack(r+([] if chiusa else [p[-1:]]))
def specchia(l): l = np.array(l, float); return np.vstack([l, l[::-1]*[-1, 1]])
def taglio(m, contorni, spesso, smusso, z=0., giro=None):
    """una tavola intagliata: contorni chiusi (il secondo dentro al primo è un buco), con gli spigoli smussati, davanti +Z"""
    import bpy
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = spesso/2-smusso; cu.bevel_depth = smusso; cu.bevel_resolution = 1; cu.offset = -smusso
    for l in contorni:
        s = cu.splines.new('POLY'); s.points.add(len(l)-1); s.use_cyclic_u = True
        for i, q in enumerate(l): s.points[i].co = (q[0], q[1], 0, 1)
    ob = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(ob); me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); P = np.array([v.co[:] for v in me.vertices]); P[:, 2] += z; F = []
    for p in me.polygons:
        v = list(p.vertices); F += [v+[-1]] if len(v) == 3 else [v] if len(v) == 4 else [[v[0], v[i], v[i+1], -1] for i in range(1, len(v)-1)]
    bpy.data.objects.remove(ob); F = np.array(F); tr = F[F[:, 3] < 0][:, :3]; qu = F[F[:, 3] >= 0]
    if giro is not None: P = P@np.array(giro, float).T
    for f in (tr, qu):
        if len(f): m.grezzo(P, np.zeros((len(P), 2)), f, 'legno')
TONDO = lambda r, n=8: [(r*np.cos(a), r*np.sin(a)) for a in np.linspace(0, 2*np.pi, n, endpoint=False)]
def filo(m, via, r, n=7, su=(0, 0, 1), scala=None, tappi=True): m.spazza(np.array(via, float), TONDO(r, n), 'legno', su=su, scala=scala, tappi=tappi)
def voluta(c, r0, r1, giri, da=0., verso=1, n=30, z=0.):
    """una spirale nel piano XY che si stringe verso il centro"""
    t = np.linspace(0, 1, n); a = np.radians(da)+verso*2*np.pi*giri*t; r = r0+(r1-r0)*t**.8; return np.stack([c[0]+r*np.cos(a), c[1]+r*np.sin(a), 0*t+z], -1)
def scatola(m, x, y, z, w, h, d, sm=.02, **k): m.trave((x-w/2, y+h/2, z), (x+w/2, y+h/2, z), d, h, smusso=min(.45, sm/min(h, d)), passo=9, **k)
def ritta(m, x, y, z, w, h, d, sm=.02): m.trave((x, y, z), (x, y+h, z), w, d, su=(0, 0, 1), smusso=min(.45, sm/min(w, d)), passo=9)
def tornito(m, prof, c=(0, 0, 0), lati=16, tappo=False, **k): m.tornio(prof, lati, 'terra', c, tappo=tappo, **k)

# ------------------------------------------------------------------ la casa
def mensole(m, y, ordini=3, k=1., tutto=True):
    """capitello a incastro: bracci che crescono verso l'alto, incrociati, con le teste d'oro"""
    m.con('rosso_cupo'); scatola(m, 0, y, 0, .62*k, .16*k, .62*k, .03)
    for i in range(ordini):
        yy, l = y+(.20+.23*i)*k, (.46+.24*i)*k
        for g in (0, 90):
            m.spingi(0, 0, 0, g); m.con('verde' if i % 2 == 0 else 'rosso'); br = specchia(curva([(0, 0), (l*.55, 0), (l*.85, .035*k), (l, .10*k)], 4)[1:]); sotto = np.vstack([br[:len(br)//2][::-1]*[-1, 1], br[:len(br)//2]]); prof = np.vstack([np.unique(np.round(sotto, 4), axis=0), [(l, .16*k), (-l, .16*k)]]); taglio(m, [prof+[0, yy]], .13*k, .012)
            m.con('oro'); [scatola(m, s*(l+.004), yy+.105*k, 0, .015, .045*k, .09*k, .004) for s in (-1, 1)]; m.con('rosso_cupo'); [scatola(m, s*(l-.09*k), yy+.155*k, 0, .19*k, .075*k, .19*k, .015) for s in ((-1, 1) if tutto else (1,))]; m.togli()
    m.con('nero')
def colonna(m):
    m.con('pietra'); scatola(m, 0, 0, 0, 1.06, .16, 1.06, .03); tornito(m, [(.50, .16), (.53, .21), (.52, .30), (.46, .37), (.47, .41), (.40, .45), (.38, .50)], lati=24)
    m.con('oro'); tornito(m, [(.375, .48), (.392, .50), (.392, .56), (.37, .585)], lati=24); m.con('rosso'); tornito(m, [(.345, .56), (.352, 1.4), (.35, 3), (.335, 4.3), (.318, 5.35)], lati=24)
    # fascia di bronzo sbalzato in basso e collare in alto: onde e borchie
    m.con('bronzo'); tornito(m, [(.356, 1.02), (.378, 1.035), (.378, 1.06), (.366, 1.075), (.366, 1.30), (.378, 1.315), (.378, 1.34), (.354, 1.355)], lati=24)
    m.con('oro')
    for i in range(12): a = i/12*2*np.pi; m.spingi(np.sin(a)*.368, 1.187, np.cos(a)*.368, np.degrees(a)); taglio(m, [np.array([(0, -.085), (.062, 0), (0, .085), (-.062, 0)])], .03, .009); m.togli()
    m.con('verde'); tornito(m, [(.327, 4.55), (.332, 4.56), (.326, 5.20), (.32, 5.21)], lati=24); m.con('oro')
    for y in (4.50, 5.19): tornito(m, [(.32, y), (.352, y+.015), (.352, y+.055), (.32, y+.07)], lati=24)
    for i in range(10):
        a = i/10*2*np.pi; m.spingi(np.sin(a)*.332, 4.875, np.cos(a)*.332, np.degrees(a)); filo(m, voluta((0, 0), .085, .012, 1.4, 200 if i % 2 else -20, 1 if i % 2 else -1, 16), .011, 5); m.togli()
    mensole(m, 5.30, 3, .86)
def mensola(m): """mezzo capitello contro il muro: sta sotto la trave di gronda, sporge verso +Z"""; mensole(m, 0, 2, .8)
def trave_dipinta(m, L=3.2):
    """tratto di trave laccata con i campi dipinti: il gioco la ripete e la allunga"""
    m.con('rosso_cupo'); scatola(m, 0, 0, 0, L, .46, .34, .03); h = L/2
    for z in (-1, 1):
        for x, w, c in ((0, L*.44, 'verde'), (-h+.30, .36, 'nero'), (h-.30, .36, 'nero')): m.con(c); scatola(m, x, .07, z*.172, w, .32, .016, .006)
        m.con('oro')
        for x, w in ((0, L*.44), (-h+.30, .36), (h-.30, .36)):
            for y in (.055, .385): scatola(m, x, y, z*.178, w+.04, .02, .018, .005)
            for s in (-1, 1): scatola(m, x+s*(w/2+.01), .065, z*.178, .02, .33, .018, .005)
        for s in (-1, 1):
            m.spingi(s*L*.11, .23, z*.186); filo(m, voluta((0, 0), .115, .015, 1.6, 180 if s > 0 else 0, s, 22), .010, 5); m.togli(); m.spingi(s*(h-.30), .23, z*.183); taglio(m, [np.array([(0, -.10), (.10, 0), (0, .10), (-.10, 0)]), np.array([(0, -.055), (.055, 0), (0, .055), (-.055, 0)])], .018, .005); m.togli()
        m.spingi(0, .23, z*.183); taglio(m, [np.array([(0, -.12), (.055, 0), (0, .12), (-.055, 0)])], .018, .005); m.togli()
def finestra(m, w=1.7, h=1.5):
    """finestra a grata alta sui muri: carta chiara, luce del giorno dietro"""
    m.con('carta_fredda'); m.riquadro((-w/2, 0, -.05), (w/2, 0, -.05), (w/2, h, -.05), (-w/2, h, -.05), seg=(3, 3)); m.con('legno')
    for x in (-w/2, w/2): ritta(m, x, -.06, 0, .14, h+.12, .16)
    for y in (-.07, h-.07): scatola(m, 0, y, .01, w+.34, .14, .2)
    grata(m, w-.14, h-.14, 0, .07, -.01, .035)
def grata(m, w, h, x0, y0, z, s, n=6):
    """il nostro disegno di grata: riquadri sfalsati attorno a un rombo"""
    nx = max(2, int(round(w/.27))); ny = max(2, int(round(h/.27)))
    for i in range(1, nx): x = x0-w/2+w*i/nx; [ritta(m, x, y0+a*h, z, s, (b-a)*h, s*.8, .003) for a, b in (((0, 1),) if i % 2 else ((0, .28), (.72, 1)))]
    for j in range(1, ny): y = y0+h*j/ny-s/2; [scatola(m, x0-w/2+(a+b)/2*w, y, z, (b-a)*w, s, s*.8, .003) for a, b in (((0, 1),) if j % 2 else ((0, .26), (.74, 1)))]
    c = A3(x0, y0+h/2, z+.004); r = min(w, h)*.24; q = [c+A3(0, r*1.25, 0), c+A3(r, 0, 0), c-A3(0, r*1.25, 0), c-A3(r, 0, 0)]; [m.trave(q[i], q[(i+1) % 4], s, s, su=(0, 0, 1), passo=9) for i in range(4)]
def paravento(m):
    """tre ante a soffietto: telaio laccato, grata in alto, pannello dipinto con i monti in basso"""
    W, H = .82, 2.15
    for i, (x, z, g) in enumerate(((-.79, .09, 14), (0, 0, -14), (.79, .09, 14))):
        m.spingi(x, 0, z, g); m.con('nero')
        for s in (-1, 1): ritta(m, s*(W/2-.03), 0, 0, .06, H, .055)
        for y in (.12, .78, H-.07): scatola(m, 0, y, 0, W, .07, .055)
        m.con('carta_calda'); [m.riquadro((s*(W/2-.05), .85, 0), (-s*(W/2-.05), .85, 0), (-s*(W/2-.05), H-.06, 0), (s*(W/2-.05), H-.06, 0), seg=(3, 2)) for s in (-1, 1)]; m.con('legno'); grata(m, W-.10, H-.93, 0, .86, .012, .020); m.con('verde'); scatola(m, 0, .19, 0, W-.08, .59, .02, .004); m.con('oro')
        for s in (-1, 1):
            m.spingi(0, 0, 0, 0 if s > 0 else 180); monti = np.vstack([curva([(-.31, .30), (-.20, .47), (-.13, .40), (.0, .62), (.11, .43), (.20, .52), (.31, .30)], 4), [(.31, .26), (-.31, .26)]]); taglio(m, [monti], .012, .003, .012); m.togli()
        for y in (H-.075,): scatola(m, 0, y+.075, 0, W+.02, .03, .07, .006)
        m.togli()
def lanterna_rossa(m):
    """appesa: l'origine è il gancio. Seta a spicchi, coperchi di bronzo, nappa"""
    n, L = 12, 48; t = np.linspace(-1, 1, 33); a = np.linspace(0, 2*np.pi, L+1); R = .30*(1-np.abs(t)**2.6*.55); P = np.stack([(R[:, None]*(1-.055*np.abs(np.sin(a*n/2))**.5*(1-.5*t[:, None]**2)*0-.05*(1-np.abs(np.sin(a*n/2)))))*np.sin(a), np.repeat((-.62+.25*t)[:, None], L+1, 1), (R[:, None]*(1-.05*(1-np.abs(np.sin(a*n/2)))))*np.cos(a)], -1); m.con('seta_accesa'); m.rete(P, np.zeros((33, L+1, 2)), 'legno'); r = np.arange(33); buio = np.where(r % 4 == 0, .30, 1.)*(1-.45*np.abs(t)**3); spic = np.where(np.arange(L+1) % 4 == 0, .62, 1.); m.Q[-1][:, :3] *= (buio[:, None]*spic[None]).reshape(-1, 1)   # stecche di bambù e spicchi cuciti
    m.con('oro'); tornito(m, [(.0, -.385), (.05, -.385), (.10, -.375), (.17, -.365), (.175, -.345), (.12, -.325), (.05, -.30), (.02, -.24), (0, -.24)][::-1][::-1], lati=16); tornito(m, [(0, -.925), (.05, -.915), (.12, -.895), (.175, -.88), (.17, -.86), (.0, -.86)], lati=16)
    [filo(m, np.stack([.012*np.sin(q)*0+q*0, q, q*0], -1), .008, 5, su=(1, 0, 0)) for q in (np.linspace(-.26, 0, 3),)]; tornito(m, [(0, -1.0), (.03, -.985), (.03, -.945), (.012, -.92)], lati=8); m.con('seta')
    for i in range(14): b = i*2.4; r = .022*np.sqrt((i+.5)/14); m.trave((np.sin(b)*r, -.99, np.cos(b)*r), (np.sin(b)*r*1.9, -1.26-.03*np.cos(i*1.7), np.cos(b)*r*1.9), .012, .012, smusso=0, passo=9, testa=False)
def trono(m):
    """largo 2 m, alto 3,1: spalliera intagliata a cresta con ali e volute d'oro, braccioli arricciati, gambe a zampa, cuscini"""
    # sedile e fascia
    m.con('rosso'); scatola(m, 0, .46, .02, 1.62, .15, 1.02, .035); m.con('nero'); scatola(m, 0, .40, .02, 1.5, .07, .94, .015); m.con('oro'); scatola(m, 0, .515, .545, 1.60, .035, .02, .006)
    fascia = np.vstack([[(-.72, .42)], curva([(-.72, .30), (-.52, .33), (-.36, .24), (-.16, .27), (0, .17), (.16, .27), (.36, .24), (.52, .33), (.72, .30)], 5), [(.72, .42)]]); m.con('rosso_cupo'); taglio(m, [fascia], .06, .014, .47); m.con('oro'); filo(m, [(*p, .505) for p in fascia[1:-1]+[0, .018]], .012, 5)
    for s in (-1, 1): filo(m, voluta((s*.30, .345), .07, .012, 1.5, 180 if s > 0 else 0, s, 20, .505), .012, 5)
    for sx in (-1, 1):
        for z in (.40, -.40):   # gambe: ginocchio largo e zampa
            m.con('rosso'); via = curva([(sx*.70, .44, z), (sx*.79, .32, z+.05*np.sign(z)), (sx*.74, .16, z+.02*np.sign(z)), (sx*.80, .05, z+.06*np.sign(z))], 4); filo(m, via, .085, 8, scala=np.linspace(1.25, .8, len(via))); m.con('oro'); tornito(m, [(.0, 0), (.12, 0), (.13, .035), (.09, .085), (.0, .095)], (sx*.80, 0, z+.06*np.sign(z)), 12)
    # spalliera: tavola di mezzo con cresta, due ali, cornice d'oro
    mezzo = np.vstack([[(.42, .60)], curva([(.42, .60), (.47, 1.2), (.44, 1.75), (.56, 2.10), (.47, 2.42), (.27, 2.52), (.20, 2.74), (0, 3.06)], 6)]); cont = np.vstack([mezzo[1:], mezzo[1:-1][::-1]*[-1, 1]]); m.con('rosso'); taglio(m, [cont], .13, .028, -.44)
    m.con('oro'); filo(m, [(*(p*[.965, 1]+[0, -.025*(p[1] > 2)]), -.368) for p in cont]+[(*(cont[0]*[.965, 1]), -.368)], .020, 6)
    dentro = curva([(0, .80), (.30, .86), (.345, 1.25), (.32, 1.68), (.20, 1.92), (0, 2.02)], 6); dentro = np.vstack([dentro, dentro[1:-1][::-1]*[-1, 1]]); m.con('petrolio'); taglio(m, [dentro], .05, .018, -.375); m.con('oro'); filo(m, [(*p, -.352) for p in dentro]+[(*dentro[0], -.352)], .014, 6)
    for i in range(3):          # imbottitura trapuntata: borchie
        for x in ((-.15, .15), (-.20, 0, .20), (-.15, .15))[i]: tornito(m, [(.022, 0), (.018, .012), (0, .018)], (0, 0, 0), 8) if False else m.grezzo(*borchia(x, 1.12+.27*i, -.348, .022), 'legno')
    # la fiamma della casata in cima, tra due volute
    fi = specchia(curva([(0, 2.13), (.085, 2.20), (.115, 2.32), (.055, 2.44), (.052, 2.56), (0, 2.78)], 6))[1:]; taglio(m, [np.unique(np.round(fi, 4), axis=0)[np.argsort(np.arctan2(*(np.unique(np.round(fi, 4), axis=0)-[0, 2.38]).T))]], .05, .014, -.362)
    for s in (-1, 1):
        filo(m, voluta((s*.27, 2.27), .155, .018, 1.9, 90, -s, 34, -.362), .020, 6, scala=np.linspace(1.15, .75, 34)); filo(m, voluta((s*.345, .80), .10, .012, 1.4, 90, s, 22, -.362), .013, 6)
        ala = np.vstack([curva([(.44, .60), (.80, .60)], 2), curva([(.80, .60), (.83, 1.05), (.96, 1.42), (.88, 1.62), (.99, 1.92), (.84, 2.02), (.74, 2.26), (.60, 2.02), (.50, 2.0)], 6), [(.45, 1.72)]])*[s, 1]; m.con('rosso_cupo'); taglio(m, [ala if s > 0 else ala[::-1]], .09, .022, -.47); m.con('oro')
        for da, a in (((.52, .75), (.90, 1.86)), ((.60, .72), (.90, 1.45)), ((.49, 1.0), (.74, 2.12))): v = curva([(s*da[0], da[1], -.418), (s*(da[0]*.75+a[0]*.25-.03), da[1]*.45+a[1]*.55, -.41), (s*a[0], a[1], -.418)], 7); filo(m, v, .017, 6, scala=np.linspace(.6, 1.15, len(v)))
        filo(m, [(*p, -.42) for p in ala[2:-1]], .013, 5)
        # braccioli
        m.con('rosso'); via = curva([(s*.80, 1.16, -.42), (s*.80, 1.12, -.1), (s*.80, 1.04, .25), (s*.80, 1.05, .50)], 5); filo(m, via, .062, 8, su=(0, 1, 0)); m.con('oro'); sp = voluta((.50, .955), .10, .02, 1.5, 90, -1, 26); filo(m, np.stack([sp[:, 0]*0+s*.80, sp[:, 1], sp[:, 0]], -1), .048, 8, su=(1, 0, 0), scala=np.linspace(1.2, .7, 26)); tornito(m, [(.0, 0), (.05, .0), (.05, .03), (0, .04)], (s*.80, 1.1, -.40), 10)
        m.con('rosso_cupo'); fianco = np.vstack([curva([(-.40, .60), (.42, .60)], 2), curva([(.42, .60), (.36, .72), (.44, .86), (.36, .99)], 5), curva([(.30, 1.02), (-.05, 1.08), (-.40, 1.13)], 4)]); buco = curva([(-.26, .72), (.10, .70), (.24, .80), (.16, .92), (-.06, .97), (-.28, 1.0)], 5, True); taglio(m, [fianco, buco], .07, .014, giro=[(0, 0, 1), (0, 1, 0), (1, 0, 0)]) if False else fiancata(m, fianco, buco, s*.80); m.con('oro'); sp = voluta((-.03, .84), .11, .015, 1.6, 200, 1, 24); filo(m, np.stack([0*sp[:, 0]+s*.80, sp[:, 1], sp[:, 0]], -1), .015, 6, su=(1, 0, 0))
    # cuscini
    cuscino(m, 0, .69, .06, .70, .085, .44, 'petrolio'); m.spingi(0, 0, 0); cuscino(m, .50, .86, .02, .20, .10, .10, 'ocra', 14); m.togli()
def fiancata(m, fuori, buco, x):
    n0 = len(m.P); m.spingi(x, 0, 0, -90); taglio(m, [fuori, buco], .07, .014); m.togli()
def borchia(x, y, z, r, n=8):
    P = [(x, y, z+r*.7)]+[(x+r*k*np.cos(a), y+r*k*np.sin(a), z+h) for k, h in ((.6, r*.5), (1, 0)) for a in np.linspace(0, 2*np.pi, n, endpoint=False)]; F = [(0, 1+i, 1+(i+1) % n) for i in range(n)]+[f for i in range(n) for f in ((1+i, 1+n+i, 1+n+(i+1) % n), (1+i, 1+n+(i+1) % n, 1+(i+1) % n))]; return np.array(P), np.zeros((len(P), 2)), np.array(F)
def cuscino(m, x, y, z, a, b, c, di, giro=0):
    """cuscino gonfio con il cordone e quattro nappe"""
    m.spingi(x, y, z, giro); m.con(di); e = lambda v, p: np.sign(v)*np.abs(v)**p; u = np.linspace(-np.pi/2, np.pi/2, 9); v = np.linspace(-np.pi, np.pi, 29); U, V = np.meshgrid(u, v, indexing='ij'); R = np.abs(np.cos(U))**.45; X = a*R*e(np.cos(V), .42); Z = c*R*e(np.sin(V), .42); q = np.clip(1-np.maximum(np.abs(X/a), np.abs(Z/c)), 0, 1)**.45; Y = b*np.sin(U)*(.25+.75*q); m.rete(np.stack([X, Y, Z], -1), np.zeros((*X.shape, 2)), 'legno', gira=False)
    m.con('oro'); g = np.stack([a*1.0*e(np.cos(v), .42), 0*v, c*1.0*e(np.sin(v), .42)], -1); filo(m, g, .014, 5, su=(0, 1, 0)); m.togli()

# ------------------------------------------------------------------ bronzi e cimeli
def tripode(m):
    """grande vaso a tre piedi, bronzo consumato"""
    m.con('bronzo_vecchio'); tornito(m, [(.0, .42), (.20, .44), (.33, .54), (.385, .68), (.38, .82), (.345, .90), (.355, .93), (.40, .95), (.40, 1.0), (.36, 1.0), (.33, .90), (.30, .75), (0, .62)], lati=28)
    for i in range(3): a = np.radians(120*i+30); d = A3(np.sin(a), 0, np.cos(a)); filo(m, curva([d*.26+A3(0, .56, 0), d*.36+A3(0, .40, 0), d*.31+A3(0, .20, 0), d*.40+A3(0, .0, 0)], 4), .062, 8, su=(0, .3, 1), scala=[1.35, 1.3, 1.2, 1.05, .95, .85, .75, .7, .7, .75, .85, 1.0, 1.1])
    for s in (-1, 1): m.spingi(s*.38, .96, 0, 90); filo(m, curva([(-.12, 0, 0), (-.13, .16, 0), (-.07, .25, 0), (.07, .25, 0), (.13, .16, 0), (.12, 0, 0)], 4), .030, 7); m.togli()
    m.con('bronzo')
    for i in range(14): a = i/14*2*np.pi; m.spingi(np.sin(a)*.384, .75, np.cos(a)*.384, np.degrees(a)); filo(m, voluta((0, 0), .062, .01, 1.3, 0, 1 if i % 2 else -1, 14), .010, 5); m.togli()
    for y, r in ((.655, .383), (.845, .372)): tornito(m, [(r-.01, y-.012), (r+.008, y), (r-.01, y+.012)], lati=28)
def vaso(m):
    """vaso alto a collo svasato con due anelli"""
    m.con('bronzo_vecchio'); tornito(m, [(.0, 0), (.17, 0), (.175, .05), (.13, .10), (.12, .14), (.20, .26), (.255, .42), (.25, .56), (.17, .70), (.105, .82), (.10, .95), (.15, 1.07), (.19, 1.11), (.185, 1.13), (.14, 1.08), (.08, .95), (0, .9)], lati=26); m.con('bronzo')
    for y, r in ((.335, .238), (.60, .234), (.80, .115)): tornito(m, [(r-.012, y-.014), (r+.01, y), (r-.012, y+.014)], lati=26)
    for s in (-1, 1): m.spingi(s*.20, .70, 0, 90); filo(m, voluta((0, -.02), .075, .075, 1, 90, 1, 17), .013, 6, tappi=False); m.togli()
    for i in range(10): a = i/10*2*np.pi; m.spingi(np.sin(a)*.252, .47, np.cos(a)*.252, np.degrees(a)); taglio(m, [np.array([(0, -.06), (.045, 0), (0, .06), (-.045, 0)])], .022, .006); m.togli()
def campana(m):
    """la campana di guerra nel suo castello laccato"""
    m.con('rosso_cupo')
    for s in (-1, 1): ritta(m, s*.62, 0, 0, .12, 1.72, .12); scatola(m, s*.62, 0, 0, .18, .12, .62, .03); m.trave((s*.62, .10, .26), (s*.62, .55, .02), .06, .06, su=(1, 0, 0)); m.trave((s*.62, .10, -.26), (s*.62, .55, -.02), .06, .06, su=(1, 0, 0))
    v = curva([(-.86, 1.78, 0), (-.62, 1.70, 0), (0, 1.68, 0), (.62, 1.70, 0), (.86, 1.78, 0)], 5); m.spazza(v, [(.075, -.07), (.075, .07), (-.075, .07), (-.075, -.07)], 'legno'); scatola(m, 0, .62, 0, 1.2, .08, .08); m.con('oro'); [scatola(m, s*.875, 1.72, 0, .03, .15, .17, .008) for s in (-1, 1)]
    m.con('bronzo_vecchio'); tornito(m, [(.0, 1.44), (.12, 1.43), (.20, 1.38), (.235, 1.27), (.255, 1.10), (.285, .94), (.33, .82), (.335, .78), (.30, .78), (.26, .9), (.0, 1.3)], lati=28); filo(m, curva([(-.07, 1.42, 0), (-.06, 1.56, 0), (0, 1.61, 0), (.06, 1.56, 0), (.07, 1.42, 0)], 4), .026, 7); m.con('bronzo')
    for y, r in ((1.30, .232), (.90, .30), (1.03, .27)): tornito(m, [(r-.008, y-.012), (r+.014, y), (r-.004, y+.012)], lati=28)
    for i in range(12): a = i/12*2*np.pi; m.grezzo(*girata(borchia(0, 0, 0, .026), a, .243, 1.165), 'legno')
def girata(b, a, r, y): P, u, f = b; c, s = np.cos(a), np.sin(a); return P@np.array([(c, 0, -s), (0, 1, 0), (s, 0, c)])+A3(s*r, y, c*r), u, f
def spada_rotta(m):
    """la lama spezzata di un capitano, su un leggio"""
    leggio(m, .62); m.spingi(0, .30, .02); lama = np.array([(-.46, .035), (.10, .040), (.17, .015), (.13, -.004), (.22, -.030), (-.46, -.035)]); m.con('ferro'); taglio(m, [lama[::-1]], .016, .006); punta = np.array([(.29, .030), (.34, .004), (.31, -.018), (.36, -.034), (.52, -.028), (.66, .004), (.52, .032)]); taglio(m, [punta[::-1]], .016, .006); m.con('oro'); scatola(m, -.475, -.095, 0, .035, .19, .05, .01); m.con('cuoio'); m.trave((-.49, 0, 0), (-.68, 0, 0), .035, .035, smusso=.3); m.con('oro'); m.grezzo(*borchia(-.70, 0, 0, .035), 'legno'); m.togli()
def leggio(m, w):
    m.con('nero'); scatola(m, 0, 0, 0, w*1.7, .05, .26, .012)
    for s in (-1, 1): m.spingi(s*w*.62, 0, 0, 90); taglio(m, [np.vstack([[(-.09, .04), (.09, .04)], curva([(.09, .04), (.035, .12), (.05, .24), (.055, .335)], 4), [(.03, .345), (.022, .27), (-.022, .27), (-.03, .345)], curva([(-.055, .335), (-.05, .24), (-.035, .12), (-.09, .04)], 4)[:-1]])], .035, .008); m.togli()
def elmo(m):
    """elmo ammaccato con cresta e paranuca, sul suo piolo"""
    m.con('nero'); tornito(m, [(.0, 0), (.15, 0), (.15, .035), (.05, .06), (.04, .26), (.07, .30), (0, .32)], lati=14); m.con('ferro'); a = np.linspace(0, 2*np.pi, 33); t = np.linspace(0, 1, 9); R = .165*np.sqrt(np.clip(1-(t**1.7)**2, 0, 1)); am = lambda A, T: 1-.16*np.exp(-((A-1.0)**2/.10+(T-.45)**2/.03)); P = np.stack([R[:, None]*np.sin(a)*am(a[None], t[:, None]), np.repeat((.30+.20*t)[:, None], 33, 1), R[:, None]*np.cos(a)*1.12*am(a[None], t[:, None])], -1); m.rete(P, np.zeros((9, 33, 2)), 'legno')
    m.con('oro'); tornito(m, [(.165, .285), (.178, .295), (.178, .325), (.166, .335)], lati=32, scala=(1, 1.12)); via = curva([(0, .36, .185), (0, .50, .12), (0, .545, 0), (0, .49, -.14), (0, .36, -.20)], 5); filo(m, via, .016, 6, su=(1, 0, 0)); tornito(m, [(.02, .53), (.035, .55), (.012, .60), (.02, .63), (0, .66)], lati=10); m.con('seta'); filo(m, curva([(0, .64, 0), (0, .74, -.06), (0, .72, -.20), (0, .56, -.30), (0, .40, -.31)], 5), .030, 7, su=(1, 0, 0), scala=np.concatenate([np.linspace(.5, 1.5, 12), np.linspace(1.4, .2, 9)]))
    m.con('ferro')
    for j in range(3): b = np.linspace(np.pi*.55, np.pi*1.45, 15); r0, r1 = .172+.022*j, .20+.022*j; m.rete(np.stack([np.stack([r0*np.sin(b), 0*b+.30-.055*j, r0*np.cos(b)*1.12], -1), np.stack([r1*np.sin(b), 0*b+.225-.055*j, r1*np.cos(b)*1.12], -1)]), np.zeros((2, 15, 2)), 'legno', gira=True); m.rete(np.stack([np.stack([r0*np.sin(b), 0*b+.30-.055*j, r0*np.cos(b)*1.12], -1), np.stack([r1*np.sin(b), 0*b+.225-.055*j, r1*np.cos(b)*1.12], -1)]), np.zeros((2, 15, 2)), 'legno')
def scudo_rotto(m):
    """scudo tondo di legno e ferro con un pezzo saltato, appeso: sporge verso +Z, il centro è l'origine"""
    b = np.linspace(0, 2*np.pi, 41)[:-1]; r = np.full(40, .52); morso = [(5, .44), (6, .33), (7, .37), (8, .24), (9, .36), (10, .45)]
    for i, v in morso: r[i] = v
    cont = np.stack([np.cos(b)*r, np.sin(b)*r], -1); m.con('legno_chiaro'); taglio(m, [cont], .05, .01); m.con('nero'); [scatola(m, 0, y, .026, 2*np.sqrt(.5**2-y*y)*(.6 if y > .2 else .98)-(0), .008, .004, .001) for y in (-.36, -.18, 0)]
    m.con('ferro'); arco = [i % 40 for i in range(10, 46)]; filo(m, [(np.cos(b[i])*.51, np.sin(b[i])*.51, .012) for i in arco], .030, 6); a = np.linspace(0, 2*np.pi, 21); t = np.linspace(0, 1, 6); R = .15*np.cos(t*np.pi/2); m.rete(np.stack([R[:, None]*np.cos(a), R[:, None]*np.sin(a), np.repeat((.028+.10*np.sin(t*np.pi/2))[:, None], 21, 1)], -1), np.zeros((6, 21, 2)), 'legno'); m.con('bronzo')
    for i in range(10): k = b[12+3*i if 12+3*i < 40 else 12+3*i-40]; m.grezzo(*borchia(np.cos(k)*.42, np.sin(k)*.42, .025, .022), 'legno')
    m.con('ferro'); [m.trave((-.10+.05*i, .30-.10*i, .028), (.12+.03*i, .05-.12*i, .028), .010, .008, su=(0, 0, 1), smusso=0, testa=False) for i in range(2)]
def bandiera_presa(m):
    """lo stendardo strappato agli avversari: asta storta, tela lacera"""
    m.con('legno'); filo(m, curva([(0, 0, 0), (.015, 1.2, 0), (-.01, 2.4, .0), (.01, 3.0, 0)], 5), .032, 8, su=(1, 0, 0)); m.con('pietra_scura'); tornito(m, [(.0, 0), (.24, 0), (.22, .14), (.10, .20), (.05, .24)], lati=14); m.con('ferro'); taglio(m, [np.array([(0, 3.34), (-.06, 3.12), (0, 2.98), (.06, 3.12)])], .03, .01); m.con('legno'); filo(m, [(-.10, 2.84, .04), (.45, 2.86, .04), (.92, 2.85, .04)], .020, 6, su=(0, 1, 0))
    r = np.random.default_rng(9); n, k = 25, 17; x = np.linspace(-.04, .88, n); fondo = 1.05+.30*np.sin(x*9)*.3+r.uniform(-.16, .20, n)+np.where((x > .50) & (x < .66), .75, 0); t = np.linspace(0, 1, k); Y = 2.84+(fondo[None]-2.84)*t[:, None]; X = np.repeat(x[None], k, 0)+.02*np.sin(t*6)[:, None]; Z = .05+.055*np.sin(X*17+t[:, None]*1.5)*(.25+t[:, None])+.03*np.sin(X*31)*t[:, None]
    for g, d in ((False, .006), (True, -.006)): m.con('ocra'); m.rete(np.stack([X, Y, Z+d], -1), np.zeros((k, n, 2)), 'legno', gira=not g)
    q = m.Q[-1]; q2 = m.Q[-2]; st = (np.abs(X-.42) < .11).ravel(); c = lin('#2c3f63')
    for z in (q, q2): z[st, :3] = c
def balla(m):
    """balla di paglia: corpo rigonfio, centinaia di fili che escono, due corde"""
    r = np.random.default_rng(31); a, b, c = .60, .40, .90; u = np.linspace(-1, 1, 15); base = lambda X, Y, Z: 1+0*X; m.varia = .10; m.con('paglia')
    def gonfia(P): k = np.array([a, b, c]); q = P/k; w = np.maximum(np.linalg.norm(q, axis=-1, keepdims=True), 1e-6); return P*.80+q/w*k*.27
    def lato(o, e1, e2):
        n1, n2 = int(np.linalg.norm(e1)*9), int(np.linalg.norm(e2)*9); s, t = np.meshgrid(np.linspace(-1, 1, n1+1), np.linspace(-1, 1, n2+1), indexing='ij'); P = o+s[..., None]*e1+t[..., None]*e2; k = np.array([a, b, c]); q = P/k; w = np.maximum(np.linalg.norm(q, axis=-1, keepdims=True), 1e-6); tondo = P/w*1.0*np.maximum(np.abs(q).max(-1, keepdims=True), 0); P = P*.80+q/w*k*.27; h = 43758.5453*np.sin(np.round(P*40)@A3(12.9, 78.2, 37.7)); P = P*(1+.05*((h % 1)-.5))[..., None]; corda = np.exp(-((np.abs(P[..., 2])-.42)/.055)**2); P[..., :2] *= (1-.075*corda)[..., None]; m.rete(P, np.zeros((*s.shape, 2)), 'legno'); return P
    F = [lato(A3(0, 0, c), A3(a, 0, 0), A3(0, -b, 0)*-1), lato(A3(0, 0, -c), A3(-a, 0, 0), A3(0, b, 0)), lato(A3(a, 0, 0), A3(0, 0, -c), A3(0, b, 0)), lato(A3(-a, 0, 0), A3(0, 0, c), A3(0, b, 0)), lato(A3(0, b, 0), A3(a, 0, 0), A3(0, 0, -c)), lato(A3(0, -b, 0), A3(a, 0, 0), A3(0, 0, c))]
    tutti = np.vstack([p.reshape(-1, 3) for p in F[:5]]); m.varia = .30
    for i in range(420):
        p = tutti[r.integers(len(tutti))]+r.normal(0, .03, 3); fuori = unit(p/A3(a, b, c)**2); lungo = unit(np.cross(fuori, r.normal(size=3))+fuori*r.uniform(.05, .75)); l = r.uniform(.07, .22); s = unit(np.cross(lungo, fuori+r.normal(0, .2, 3)))*.0065; g = p+lungo*l+A3(0, -.25*l*r.random(), 0); m.grezzo([p-s, p+s, p+lungo*l*.5+s, p+lungo*l*.5-s, g], np.zeros((5, 2)), [[0, 1, 2], [0, 2, 3], [3, 2, 4]], 'legno'); m.grezzo([p-s, p+s, p+lungo*l*.5+s, p+lungo*l*.5-s, g], np.zeros((5, 2)), [[2, 1, 0], [3, 2, 0], [4, 2, 3]], 'legno')
    m.varia = .05; m.con('corda')
    for z in (-.42, .42): v = np.linspace(0, 2*np.pi, 33); e = lambda q: np.sign(q)*np.abs(q)**.42; quad = np.stack([np.cos(v), np.sin(v)], -1); quad /= np.abs(quad).max(-1, keepdims=True); via = gonfia(np.stack([a*quad[:, 0], b*quad[:, 1], 0*v+z], -1)); via[:, :2] *= .945; filo(m, via, .020, 6, tappi=False)
    for P in m.P: P[:, 1] += .39
def attrezzi(m):
    """rastrelliera a muro della forgia: tre martelli, due tenaglie, una lima. Sporge verso +Z"""
    m.con('legno'); [scatola(m, 0, y, .03, 2.2, .10, .05, .012) for y in (0, .62)]; m.con('ferro')
    for x in np.linspace(-.95, .95, 7): m.trave((x, .66, .05), (x, .69, .15), .018, .018)
    for x, k in ((-.90, 1), (-.52, .8), (.90, 1.15)): m.con('legno_chiaro'); m.trave((x, -.12*k, .11), (x, .74, .11), .035, .028, su=(0, 0, 1)); m.con('ferro'); scatola(m, x, .66, .11, .24*k, .10*k, .09*k, .02)
    for x in (-.12, .30):
        for s in (-1, 1): filo(m, curva([(x+s*.055, -.15, .11), (x+s*.04, .25, .11), (x-s*.02, .47, .11), (x-s*.065, .60, .11), (x-s*.015, .74, .11)], 5), .013, 6)
        m.grezzo(*borchia(x, .43, .12, .026), 'legno')
    m.con('ferro'); m.trave((.60, .02, .11), (.60, .60, .11), .035, .012, su=(0, 0, 1)); m.con('legno_chiaro'); m.trave((.60, .60, .11), (.60, .74, .11), .035, .035)
def mantice(m):
    """il mantice a pieghe, con la canna verso +X"""
    m.con('legno'); [scatola(m, 0, 0, z, 1.3, .09, .09, .015) for z in (-.32, .32)]; [ritta(m, x, .05, z, .08, .62, .08) for x in (-.5, .45) for z in (-.32, .32)]; sag = lambda k: np.array([(.62, 0), (.30, .16*k), (-.20, .33*k), (-.55, .30*k), (-.62, .16*k), (-.62, -.16*k), (-.55, -.30*k), (-.20, -.33*k), (.30, -.16*k)])
    for y, d in ((.62, 0), (1.02, .16)): m.con('legno_chiaro'); s = sag(1); P = np.stack([np.stack([s[:, 0], y+h+d*(.62-s[:, 0])/1.24, s[:, 1]], -1) for h in (0, .05)]); P = np.concatenate([P, P[:, :1]], 1); m.rete(P, np.zeros((*P.shape[:2], 2)), 'legno'); m.grezzo(P[1, :-1], np.zeros((9, 2)), [[0, i, i+1] for i in range(1, 8)], 'legno'); m.grezzo(P[0, :-1], np.zeros((9, 2)), [[0, i+1, i] for i in range(1, 8)], 'legno')
    m.con('cuoio'); R = []
    for j in range(9): t = j/8; s = sag(.94 if j % 2 else .80)*(1 if j % 2 else .93); R.append(np.stack([s[:, 0], .66+t*(.36+.16*(.62-s[:, 0])/1.24), s[:, 1]], -1))
    R = np.array(R); R = np.concatenate([R, R[:, :1]], 1); m.rete(R, np.zeros((*R.shape[:2], 2)), 'legno'); m.con('ferro'); filo(m, [(.55, .68, 0), (.80, .66, 0), (1.12, .62, 0)], .05, 9, su=(0, 1, 0), scala=[1.3, 1, .7]); m.con('legno'); m.trave((-.60, 1.26, 0), (-1.15, 1.42, 0), .06, .06)

TUTTI = dict(colonna=(colonna, .8), mensola=(mensola, .5), trave=(trave_dipinta, .3), finestra=(finestra, .3), paravento=(paravento, .5), lanterna_rossa=(lanterna_rossa, .3), trono=(trono, .6), tripode=(tripode, .5), vaso=(vaso, .5), campana=(campana, .6), spada_rotta=(spada_rotta, .3), elmo=(elmo, .3), scudo_rotto=(scudo_rotto, .3), bandiera_presa=(bandiera_presa, .5), balla=(balla, .35), attrezzi=(attrezzi, .3), mantice=(mantice, .5))
SENZA_SUOLO = {'mensola', 'trave', 'finestra', 'lanterna_rossa', 'scudo_rotto', 'attrezzi'}
def provino(obs, cartella):
    """una foto per controllo: i pezzi in fila con i loro colori"""
    import bpy; sc = bpy.context.scene; mt = bpy.data.materials.new('p'); mt.use_nodes = True; N = mt.node_tree; bs = N.nodes['Principled BSDF']; at = N.nodes.new('ShaderNodeAttribute'); at.attribute_name = '_dati'; g = N.nodes.new('ShaderNodeVectorMath'); g.operation = 'MULTIPLY'; N.links.new(at.outputs['Vector'], g.inputs[0]); N.links.new(at.outputs['Vector'], g.inputs[1]); N.links.new(g.outputs[0], bs.inputs['Base Color']); uv = N.nodes.new('ShaderNodeUVMap'); se = N.nodes.new('ShaderNodeSeparateXYZ'); N.links.new(uv.outputs[0], se.inputs[0]); N.links.new(se.outputs[0], bs.inputs['Roughness'])
    x = 0
    for o in obs:
        o.data.materials.clear(); o.data.materials.append(mt); b = np.array(o.bound_box); w = b[:, 0].max()-b[:, 0].min(); o['x0'] = 0.; o.location.x = x-b[:, 0].min(); o.location.z = -b[:, 2].min(); x += w+.35
    alto = max(o.dimensions.z for o in obs); L = max(x, alto*1.6); cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); cam.data.type = 'ORTHO'; cam.data.ortho_scale = L*1.02; cam.location = (x/2+2.4, -12, alto/2+3.2); from mathutils import Vector; cam.rotation_euler = (Vector((x/2, 0, alto/2))-cam.location).to_track_quat('-Z', 'Y').to_euler(); sc.camera = cam
    for loc, e, en, col in ((( 4, -8, 8), 4, 900, (1, .85, .7)), ((-5, -5, 6), 3, 500, (.7, .8, 1))): l = bpy.data.lights.new('l', 'AREA'); l.energy = en; l.size = e; l.color = col; o = bpy.data.objects.new('l', l); o.location = (loc[0]+x/2, loc[1], loc[2]); o.rotation_euler = (Vector((x/2, 0, 1))-o.location).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
    sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.25, .25, .27, 1); sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.render.resolution_x, sc.render.resolution_y = 1500, int(1500*max(.35, min(1., alto*1.12/L))); sc.render.filepath = cartella; bpy.ops.render.render(write_still=True)
    for o in obs: o.location = (0, 0, 0)

if __name__ == '__main__':
    arg = [a for a in sys.argv[1:] if not a.startswith('--')]; foto = next((a[7:] for a in sys.argv if a.startswith('--foto=')), None); nomi = arg[1].split(',') if len(arg) > 1 else list(TUTTI); pulisci(); obs = []
    for i, n in enumerate(nomi): f, ao = TUTTI[n]; m = Arredo(100+i); f(m); obs.append(cotto(m, n, ao, suolo=n not in SENZA_SUOLO))
    if foto: provino(obs, foto)
    esporta(obs, arg[0])
