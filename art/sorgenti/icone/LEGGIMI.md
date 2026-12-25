# Icone degli oggetti e fucina

Modelli veri, scritti in Python e resi con Blender (Cycles) su fondo trasparente. Niente modelli scaricati: ogni pezzo nasce da questi file.

- Serve: Python 3.13 con `bpy` 5.3.1, `numpy`, `scipy`, `pillow`.
- `python3 art/sorgenti/icone/fai.py` rifà tutto; `fai.py spada elmo-32` solo quelle; `--prova --uscita cartella` una prova veloce.
- `python3 art/sorgenti/icone/fucina.py` rifà la scena del Fabbro (`--prova uscita.png` per la prova).
- `python3 art/sorgenti/icone/indice.py` riscrive `indice.json` (lo fa già `fai.py` a ogni icona).
- `python3 art/sorgenti/icone/tavola.py cartella uscita.png [filtri]` fa la tavola di controllo, grande e a 48 px.

Uscite in `apps/client/public/icone/oggetti`: 128 px per casella, `<forma>-<livello da cui vale>.webp`, oppure `<forma>.webp` se la forma ha un solo disegno.

| File | Che cosa contiene |
|---|---|
| `base.py` | geometria, materiali dipinti per vertice, luci, resa, ritocco a pennello |
| `materie.py` | metalli, cuoi, stoffe e fasce di livello (1, 10, 20, 32, 52) |
| `fuoco.py` | il fuoco volumetrico della fucina e del braciere |
| `regni.py` | le tinte della serie 32: Solenne bianco, oro e cremisi; Umbrar ardesia, viola e argento |
| `figure.py` | maschere (lupo al 10, ariete al 20, belva dal 32; `fiera` è il muso intero della serie 32), pieghe, lamelle, pelo |
| `armi.py`, `armature.py`, `accessori.py`, `oggetti.py` | le forme; in fondo a ognuno la lista `FORME` |

Per aggiungere una forma: una funzione che modella e ritorna le caselle (larghezza, altezza), poi una riga in `FORME`.

Le forme `<forma>_umbrar` (corazza, tenuta, giaco, veste, elmo, scudo, stivali) sono la serie 32 del regno di Umbrar; quelle senza suffisso sono di Solenne (docs/06).
Le tre pergamene hanno il nome dell'oggetto: `pergamena_del_ritorno` (azzurra, porta), `pergamena_del_rinnovo` (verde, spirali), `pergamena_dell_incisione` (rossa, scalpello). `pergamena` è quella generica: un rotolo chiuso con il nastro ocra.
