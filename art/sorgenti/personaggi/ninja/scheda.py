"""Scheda a più viste del Ninja per la scelta di Daniele: A e B da davanti, tre quarti, lato, dietro, volti e particolari; in fondo i due nel Borgo accanto al Guerriero.
Uso: python scheda.py scatti <cartella di lavoro>          (studio, dal .blend)
     python scheda.py tavola <lavoro A> <lavoro B> <Borgo da davanti.png> <Borgo da dietro.png> <uscita.png>"""
import os, sys, math
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(QUI, '../guerriero'))
from PIL import Image, ImageDraw, ImageFont
W0, H0 = 490, 980; QV = 656
FIG = [('fronte', 0, 0), ('tre', 38, 3), ('lato', 90, 0), ('dietro', 180, 0)]
VISI = [('volto', 0, 0, (0, -.02, 1.705), .36), ('volto3', 40, 2, (0, -.03, 1.700), .40), ('vita', 172, 0, (0, 0, 1.17), .66)]
def scatti(lav):
    import bpy, studio, posa, numpy as np
    bpy.ops.wm.open_mainfile(filepath=lav + '/guerriero.blend'); ao = bpy.data.objects['scheletro']; sk = posa.leggi(ao)
    p = dict(tes=(0, 0, 4), bus=(2, 0, 4), bacr=(0, 0, -6), pl=(.13, -.10, 0), pla=(0, 14), pr=(-.13, .05, 0), pra=(0, -30), ml=(.315, -.03, .93), md=(-.325, .0, .93), lama=(-.1, -.8, -.5), pugno=.45)
    D, bac = sk.risolvi({**posa.BASE, **{k: (posa.norm(np.array(v, float)) if k == 'lama' else np.array(v, float) if isinstance(v, tuple) else v) for k, v in p.items()}}); posa.quiete(sk, D, bac); posa.applica(ao, sk, D, bac); bpy.context.view_layer.update()
    studio.allestisci(int(os.environ.get('CAMP', 40))); s = bpy.context.scene; s.view_settings.exposure = .28; n = s.world.node_tree; m = next(x for x in n.nodes if x.type == 'MIX_RGB'); m.inputs[1].default_value = (.42, .41, .41, 1); m.inputs[2].default_value = (*studio.srgb('#8D867C'), 1)
    for nome, az, el in FIG: studio.scatta(f'{lav}/s_{nome}.png', (0, 0, .975), 2.02, az=az, el=el, w=W0, h=H0)
    for nome, az, el, c, a in VISI: studio.scatta(f'{lav}/s_{nome}.png', c, a, az=az, el=el, w=QV, h=QV)
def tavola(a, b, borgo, borgo2, usc):
    F = next(f for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf') if os.path.exists(f)); f = lambda n: ImageFont.truetype(F, n); W = 4 * W0 + 5 * 8; T = 150; q2 = (W - 24) // 2
    def ritaglio(p):      # la camera è quella del gioco (6,4 m): si taglia solo il paesaggio intorno
        i = Image.open(p).convert('RGB'); w, h = i.size; r = i.crop((int(w * .335), int(h * .30), int(w * .665), int(h * .765))); return r.resize((q2, int(r.height * q2 / r.width)), 3)
    B = [ritaglio(borgo), ritaglio(borgo2)]; H = 2 * (T + H0 + QV + 24) + 110 + B[0].height + 100; o = Image.new('RGB', (W, H), '#1B1A19'); d = ImageDraw.Draw(o); y = 0
    for lav, l, t in ((a, 'A', 'sobrio, da ombra'), (b, 'B', 'ricco, argento e stoffe che volano')):
        d.text((26, y + 8), l, font=f(130), fill='#E9E4DA'); d.text((160, y + 62), t, font=f(54), fill='#A9C4BE'); y += T
        for i, (n, *_) in enumerate(FIG): o.paste(Image.open(f'{lav}/s_{n}.png').convert('RGB'), (8 + i * (W0 + 8), y))
        y += H0 + 8; q = (W - 32) // 3
        for i, (n, *_) in enumerate(VISI): o.paste(Image.open(f'{lav}/s_{n}.png').convert('RGB').resize((q, QV), 3), (8 + i * (q + 8), y))
        y += QV + 16
    d.text((26, y + 22), 'Nel gioco, accanto al Guerriero', font=f(54), fill='#A9C4BE'); y += 110
    for k, (i, nomi) in enumerate(zip(B, (('A', 'Guerriero', 'B'), ('B', 'Guerriero', 'A')))):
        x = 8 + k * (q2 + 8); o.paste(i, (x, y))
        for n, u in zip(nomi, (.20, .50, .80)): d.text((x + q2 * u, y + i.height + 46), n, font=f(72 if len(n) == 1 else 40), fill='#E9E4DA', anchor='mm')
    o.save(usc)
if __name__ == '__main__': scatti(os.path.abspath(sys.argv[2])) if sys.argv[1] == 'scatti' else tavola(*sys.argv[2:7])
