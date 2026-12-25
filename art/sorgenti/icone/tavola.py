"""Tavola di controllo: python3 tavola.py cartella uscita.png [filtro...]  -> tutte le icone grandi e a 48 px per casella sul fondo della casella."""
import sys, os
from PIL import Image, ImageDraw
def tavola(cart, us, filtri=(), casella=128, larga=1800, nomi=True):
    f = sorted(x for x in os.listdir(cart) if x.endswith(('.webp', '.png')) and (not filtri or any(x.startswith(k) for k in filtri))); righe = []; r = []; x = 0
    for n in f:
        im = Image.open(os.path.join(cart, n)).convert('RGBA'); im = im.resize((im.width * casella // 128, im.height * casella // 128), 1) if casella != 128 else im
        if x + im.width + 10 > larga: righe.append(r); r = []; x = 0
        r.append((n, im, x)); x += im.width + 10
    righe.append(r); H = sum(max(i.height for _, i, _ in r) + 26 for r in righe if r); o = Image.new('RGB', (larga, H + 10), '#0d0a08'); d = ImageDraw.Draw(o); y = 8
    for r in righe:
        if not r: continue
        for n, im, x in r: d.rectangle([x, y, x + im.width, y + im.height], fill='#1a1512', outline='#4a3a26'); o.paste(im, (x, y), im); nomi and d.text((x + 2, y + im.height + 4), n.rsplit('.', 1)[0], fill='#a89878')
        y += max(i.height for _, i, _ in r) + 26
    o.save(us); return o.size
if __name__ == '__main__': print(tavola(sys.argv[1], sys.argv[2], sys.argv[3:]), tavola(sys.argv[1], sys.argv[2].replace('.png', '-48.png'), sys.argv[3:], 48, 900, False))
