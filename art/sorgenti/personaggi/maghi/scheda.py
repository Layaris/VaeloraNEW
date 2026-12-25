"""Scheda di scelta per Daniele: proposta A e proposta B, davanti, tre quarti, dietro e volto.
Uso: python scheda.py scatti <cartella di lavoro> ; python scheda.py tavola <lavoro A> <lavoro B> <titolo> <frase A> <frase B> <uscita.jpg>"""
import os, sys
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(QUI, '../guerriero'))
W0, H0 = 560, 1120; Q = 556
FIG = [('fronte', 0, 0, (0, 0, .955), 2.06), ('tre', 38, 3, (0, 0, .955), 2.06), ('dietro', 180, 0, (0, 0, .955), 2.06)]; VISI = [('volto', 14, 0, (0, -.02, 1.70), .44), ('schiena', 168, 4, (0, 0, 1.42), .92)]
def scatti(lav):
    import bpy, studio, posa, numpy as np
    bpy.ops.wm.open_mainfile(filepath=lav + '/guerriero.blend'); ao = bpy.data.objects['scheletro']; sk = posa.leggi(ao)
    for o in bpy.data.objects: o.hide_render = o.name.startswith('taglio')
    p = dict(tes=(0, 0, 4), bus=(2, 0, 4), bacr=(0, 0, -6), pl=(.13, -.10, 0), pla=(0, 14), pr=(-.13, .05, 0), pra=(0, -30), ml=(.335, -.03, .93), md=(-.345, .0, .93), lama=(-.1, -.8, -.5), pugno=.45)
    D, bac = sk.risolvi({**posa.BASE, **{k: (posa.norm(np.array(v, float)) if k == 'lama' else np.array(v, float) if isinstance(v, tuple) else v) for k, v in p.items()}}); posa.quiete(sk, D, bac); posa.applica(ao, sk, D, bac); bpy.context.view_layer.update()
    studio.allestisci(int(os.environ.get('CAMP', 40))); s = bpy.context.scene; s.view_settings.exposure = .28; n = s.world.node_tree; m = next(x for x in n.nodes if x.type == 'MIX_RGB'); m.inputs[1].default_value = (.42, .41, .41, 1); m.inputs[2].default_value = (*studio.srgb('#8D867C'), 1)
    for nome, az, el, c, a in FIG: studio.scatta(f'{lav}/s_{nome}.png', c, a, az=az, el=el, w=W0, h=H0)
    for nome, az, el, c, a in VISI: studio.scatta(f'{lav}/s_{nome}.png', c, a, az=az, el=el, w=Q, h=Q)
def tavola(a, b, titolo, fa, fb, usc):
    from PIL import Image, ImageDraw, ImageFont
    F = next(f for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf') if os.path.exists(f)); f = lambda n: ImageFont.truetype(F, n); W = 3 * (W0 + 8) + Q + 8; T = 110; o = Image.new('RGB', (W, 90 + 2 * (T + H0 + 12)), '#1B1A19'); d = ImageDraw.Draw(o); d.text((24, 18), titolo, font=f(50), fill='#E9E4DA'); y = 90
    for lav, l, t in ((a, 'A', fa), (b, 'B', fb)):
        d.text((24, y + 2), l, font=f(90), fill='#E9E4DA'); d.text((120, y + 38), t, font=f(40), fill='#B9B3C8'); y += T
        for i, (n, *_) in enumerate(FIG): o.paste(Image.open(f'{lav}/s_{n}.png').convert('RGB'), (8 + i * (W0 + 8), y))
        for i, (n, *_) in enumerate(VISI): o.paste(Image.open(f'{lav}/s_{n}.png').convert('RGB'), (8 + 3 * (W0 + 8), y + i * (Q + 8)))
        y += H0 + 12
    o.save(usc, quality=90)
if __name__ == '__main__': scatti(os.path.abspath(sys.argv[2])) if sys.argv[1] == 'scatti' else tavola(*sys.argv[2:8])
