#!/bin/bash
# Rifà attacchi, "colpito", tiro, cadute, passo e corsa dei nemici umani e li mette nei modelli del gioco, senza ricostruire i corpi.
# Uso: mosse_umane.sh <cartella di lavoro> [predone bruto predona gobbo]
# La cartella deve avere intero/{predone,bruto}[_l1,_l2].glb: i due modelli interi (con le mosse '~b') da cui 'varianti.mjs sdoppia' ricava i gemelli.
set -e; L=$(realpath "$1"); shift; cd "$(dirname "$0")"; P=../../../apps/client/public/modelli/mostri; C=${*:-predone bruto predona gobbo}; due=
for n in $C; do
  case $n in predone|bruto) due="$due $n"; da=$L/intero;; *) da=$P;; esac
  node leggi_mosse.mjs $da/$n.glb $L/$n.json > /dev/null; mkdir -p $L/umane; mv $L/$n.json $L/umane/$n.json; python3 -B mosse_umane.py $L/umane $n
  node mosse_umane.mjs $L/umane/${n}_umane.json $da/$n.glb $L/umane/$n.glb; cp $L/umane/$n.glb $P/$n.glb
  if [ $da = $L/intero ]; then cp $L/intero/${n}_l1.glb $L/intero/${n}_l2.glb $P/; fi
done
# cappucci e mantelline da vicino: collo morbido, piega sull'orecchio distesa, bordi curvi
for n in $C; do case $n in predone|gobbo) for l in 0 1 2; do c=$([ $l = 0 ] || echo _l$l); node cappuccio.mjs leggi $P/$n$c.glb $L/umane/cap.json; python3 cappuccio.py $L/umane/cap.json $L/umane/cap2.json $l; node cappuccio.mjs scrivi $P/$n$c.glb $L/umane/cap2.json $P/$n$c.glb; done;; esac; done
# i pezzi che pendono (mantello di Ramiro, corde, reti, fiamme) si ricalcolano sulle mosse nuove
node varianti.mjs estrai $L $C; python3 varianti.py $L $C > $L/umane/pezzi.log; node varianti.mjs unisci $L $C | cut -c1-60
for n in $due; do mkdir -p $L/intero_nuovo; cp $P/$n.glb $P/${n}_l1.glb $P/${n}_l2.glb $L/intero_nuovo/; done
if [ -n "$due" ]; then mkdir -p $L/gemelli; ln -sfn ../intero_nuovo $L/gemelli/intero; node varianti.mjs sdoppia $L/gemelli $due; fi
