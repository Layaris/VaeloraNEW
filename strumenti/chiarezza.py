"""Il metallo riflette di più a ogni grado? Misura gli stessi ritagli da +0 a +9.
Uso: python3 strumenti/chiarezza.py <cartella>
Nella cartella servono dieci scatti per vista, stessa luce e stessa posa: Gf0..9.jpg (figura, 560x860),
Gp0..9.jpg (petto, 560x560), Gk0..9.jpg (ginocchia, 560x560), Gw0..9.jpg (di spalle, 500x600).
Da +7 un riflesso corre sul metallo: lo scatto va fatto quando non è su quel pezzo, se no la misura conta lui.
Da +0 a +8: chiarezza, cioè il quarto più luminoso del ritaglio, sempre in salita.
A +9 il campo diventa nero e la chiarezza media scende apposta: lì conta lo stacco fra i riflessi e il fondo,
che deve restare vicino a quello di +7, l'ultimo grado dorato: al massimo un decimo in meno. L'emblema no: a +9 la schiena è bronzo scuro per scelta. A ogni grado i punti bruciati al bianco restano sotto il 2%.
Esce con errore se un pezzo non passa."""
import sys
import numpy as np
from PIL import Image

RITAGLI = {
    'lama': ('f', (20, 470, 150, 715)), 'fibbia': ('p', (180, 195, 320, 350)), 'bracciale': ('p', (445, 190, 545, 400)),
    'ginocchiera': ('k', (370, 185, 460, 310)), 'schiniere': ('k', (300, 300, 420, 480)), 'emblema': ('w', (225, 170, 285, 235)),
}
cartella, tutto = sys.argv[1], True
for nome, (vista, zona) in RITAGLI.items():
    chiaro, stacco, bianco = [], [], []
    for grado in range(10):
        a = np.asarray(Image.open(f'{cartella}/G{vista}{grado}.jpg').convert('RGB').crop(zona), float) / 255
        v, l = np.sort(a.max(2).ravel()), np.sort((a @ [.2126, .7152, .0722]).ravel())
        n = len(v)
        chiaro.append(v[-(n // 4):].mean() * 100)
        stacco.append((l[-(n // 50):].mean() - l[:n // 4].mean()) * 100)
        bianco.append((a.min(2) > .95).mean() * 100)
    sale = all(b > a for a, b in zip(chiaro[:9], chiaro[1:9]))
    stacca, brucia = nome == 'emblema' or stacco[9] >= stacco[7] * .9, max(bianco) >= 2
    tutto &= sale and stacca and not brucia
    print(f'{nome:12s}', ' '.join(f'{x:5.1f}' for x in chiaro[:9]), 'SALE' if sale else 'CALA',
          f'| stacco +7 {stacco[7]:.0f} +9 {stacco[9]:.0f}', 'bene' if stacca else 'POCO', f'| bianco {max(bianco):.1f}%', f'a +{bianco.index(max(bianco))} BRUCIA' if brucia else '')
sys.exit(0 if tutto else 1)
