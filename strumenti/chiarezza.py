"""Il metallo diventa più chiaro a ogni grado? Misura gli stessi ritagli da +0 a +9.
Uso: python3 strumenti/chiarezza.py <cartella>
Nella cartella servono dieci scatti per vista, stessa luce e stessa posa: Gf0..9.jpg (figura, 560x860),
Gp0..9.jpg (petto, 560x560), Gk0..9.jpg (ginocchia, 560x560), Gw0..9.jpg (di spalle, 500x600).
Per ogni pezzo prende il quarto più luminoso del ritaglio. Esce con errore se anche un solo pezzo cala."""
import sys
import numpy as np
from PIL import Image

RITAGLI = {
    'lama': ('f', (20, 470, 150, 715)), 'fibbia': ('p', (180, 195, 320, 350)), 'bracciale': ('p', (445, 190, 545, 400)),
    'ginocchiera': ('k', (370, 185, 460, 310)), 'schiniere': ('k', (300, 300, 420, 480)), 'emblema': ('w', (225, 170, 285, 235)),
}
cartella, tutto = sys.argv[1], True
for nome, (vista, zona) in RITAGLI.items():
    valori = []
    for grado in range(10):
        a = np.asarray(Image.open(f'{cartella}/G{vista}{grado}.jpg').convert('RGB').crop(zona), float) / 255
        v = np.sort(a.max(2).ravel())
        valori.append(v[-(len(v) // 4):].mean() * 100)
    sale = all(b > a for a, b in zip(valori, valori[1:]))
    tutto &= sale
    print(f'{nome:12s}', ' '.join(f'{x:5.1f}' for x in valori), 'SALE' if sale else 'CALA')
sys.exit(0 if tutto else 1)
