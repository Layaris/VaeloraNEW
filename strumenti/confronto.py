#!/usr/bin/env python3
"""Tavole di confronto fianco a fianco, tutte alla stessa altezza e con didascalia.

Servono al revisore e a Daniele: il nostro risultato si giudica sempre accanto al riferimento.

Due immagini (riferimento e nostro):
  python3 strumenti/confronto.py riferimento.png nostro.png uscita.png --titolo "Volto del guerriero, giro 3"

Tre immagini (grafica vecchia, riferimento, nostro):
  python3 strumenti/confronto.py vecchio.png riferimento.png nostro.png uscita.png --titolo "Villaggio"

Tavola a righe, larghezza fissa (ogni immagine è "file|didascalia"):
  python3 strumenti/confronto.py --tavola uscita.png --larghezza 1600 --titolo "Traguardo" \\
      --riga "a.png|Prima" "b.png|Dopo" --riga "c.png|Dettaglio"

Opzioni: --altezza 720 (altezza delle immagini), --didascalie "Riferimento" "Nostro" (cambia i testi).
Serve Pillow:  pip install pillow
"""
import argparse
import os
import sys
import unicodedata

from PIL import Image, ImageDraw, ImageFont, ImageOps

FONDO, FASCIA, TESTO, ORO = "#14110E", "#1F1A15", "#F1E7D3", "#D9A441"
MARGINE, SPAZIO = 16, 12
CARATTERI = {
    False: ["/usr/share/fonts/opentype/inter/Inter-Medium.otf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
            "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf", "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf",
            "DejaVuSans.ttf", "Arial.ttf", "/System/Library/Fonts/Helvetica.ttc"],
    True: ["/usr/share/fonts/opentype/inter/Inter-SemiBold.otf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
           "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf", "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf",
           "DejaVuSans-Bold.ttf", "Arial Bold.ttf", "/System/Library/Fonts/Helvetica.ttc"],
}


RISERVA = False                                  # vero se si usa il carattere di Pillow, che non ha le lettere accentate


def carattere(px, grassetto=False):
    global RISERVA
    for p in CARATTERI[grassetto]:
        try:
            return ImageFont.truetype(p, px)
        except OSError:
            continue
    RISERVA = True
    try:
        return ImageFont.load_default(size=px)   # Pillow 10.1 o più recente
    except TypeError:
        return ImageFont.load_default()


def apri(percorso):
    if not os.path.exists(percorso):
        sys.exit(f"Non trovo l'immagine: {percorso}")
    im = ImageOps.exif_transpose(Image.open(percorso))
    if im.mode in ("RGBA", "LA", "P"):           # trasparenza sopra un grigio neutro, uguale per tutte
        im = im.convert("RGBA")
        base = Image.new("RGBA", im.size, "#5F5146")
        im = Image.alpha_composite(base, im)
    return im.convert("RGB")


def a_capo(testo, font, largo, massimo=2):
    """Divide il testo in righe che entrano in 'largo'; se non basta, accorcia con i puntini."""
    if RISERVA:
        testo = unicodedata.normalize("NFKD", testo).encode("ascii", "ignore").decode()
    righe, riga = [], ""
    for parola in testo.split():
        prova = (riga + " " + parola).strip()
        if riga and font.getlength(prova) > largo:
            righe.append(riga)
            riga = parola
        else:
            riga = prova
    if riga:
        righe.append(riga)
    if len(righe) > massimo:
        righe = righe[:massimo]
        righe[-1] += "..."
    while righe and font.getlength(righe[-1]) > largo and len(righe[-1]) > 4:
        righe[-1] = righe[-1][:-4].rstrip() + "..."
    return righe


def componi(righe, uscita, titolo="", larghezza=None, altezza=720):
    """righe = [[(percorso, didascalia), ...], ...]. Con 'larghezza' ogni riga riempie la tavola, altrimenti vale 'altezza'."""
    font, fonT = carattere(18), carattere(26, True)
    passo = 24
    blocchi, largo = [], 0
    for riga in righe:
        im = [(apri(p), d) for p, d in riga]
        forme = [i.width / i.height for i, _ in im]
        h = altezza
        if larghezza:
            h = int((larghezza - 2 * MARGINE - SPAZIO * (len(im) - 1)) / sum(forme))
        im = [(i.resize((max(1, round(h * f)), h), Image.LANCZOS), d) for (i, d), f in zip(im, forme)]
        testi = [a_capo(d, font, i.width - 16) for i, d in im]
        fascia = 14 + passo * max((len(t) for t in testi), default=0) if any(testi) else 0
        blocchi.append((im, testi, fascia, h))
        largo = max(largo, sum(i.width for i, _ in im) + SPAZIO * (len(im) - 1))
    W = larghezza or largo + 2 * MARGINE
    testata = 56 if titolo else MARGINE
    H = testata + sum(f + h + SPAZIO for _, _, f, h in blocchi) + MARGINE - SPAZIO
    tavola = Image.new("RGB", (W, H), FONDO)
    d = ImageDraw.Draw(tavola)
    if titolo:
        d.text((MARGINE, 14), a_capo(titolo, fonT, W - 2 * MARGINE, 1)[0], font=fonT, fill=ORO)
    y = testata
    for im, testi, fascia, h in blocchi:
        x = MARGINE
        for (i, _), t in zip(im, testi):
            if fascia:
                d.rectangle([x, y, x + i.width - 1, y + fascia - 1], fill=FASCIA)
                for k, r in enumerate(t):
                    d.text((x + 8, y + 6 + k * passo), r, font=font, fill=TESTO)
            tavola.paste(i, (x, y + fascia))
            x += i.width + SPAZIO
        y += fascia + h + SPAZIO
    cartella = os.path.dirname(os.path.abspath(uscita))
    os.makedirs(cartella, exist_ok=True)
    tavola.save(uscita, optimize=True) if uscita.lower().endswith(".png") else tavola.save(uscita, quality=92)
    print(f"{uscita}: {W} x {H} px, {os.path.getsize(uscita) // 1024} KB")


def main():
    p = argparse.ArgumentParser(description="Tavole di confronto fianco a fianco.", epilog=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("immagini", nargs="*", help="2 immagini + uscita, oppure 3 immagini + uscita")
    p.add_argument("--titolo", default="")
    p.add_argument("--altezza", type=int, default=720)
    p.add_argument("--didascalie", nargs="+", help="una per immagine")
    p.add_argument("--tavola", metavar="USCITA", help="tavola a righe con larghezza fissa")
    p.add_argument("--larghezza", type=int, default=1600)
    p.add_argument("--riga", action="append", nargs="+", metavar="FILE|TESTO")
    a = p.parse_args()
    if a.tavola:
        if not a.riga:
            p.error("con --tavola serve almeno una --riga")
        righe = [[tuple((x.split("|", 1) + [""])[:2]) for x in r] for r in a.riga]
        return componi(righe, a.tavola, a.titolo, larghezza=a.larghezza)
    if len(a.immagini) not in (3, 4):
        p.error("servono 2 immagini + uscita, oppure 3 immagini + uscita")
    *ingresso, uscita = a.immagini
    pronte = ["Riferimento", "Nostro"] if len(ingresso) == 2 else ["Grafica vecchia", "Riferimento", "Nostro"]
    testi = a.didascalie or pronte
    if len(testi) != len(ingresso):
        p.error(f"servono {len(ingresso)} didascalie")
    componi([list(zip(ingresso, testi))], uscita, a.titolo, altezza=a.altezza)


if __name__ == "__main__":
    main()
