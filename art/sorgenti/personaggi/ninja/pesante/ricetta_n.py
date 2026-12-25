"""Armatura pesante del Ninja: leggera e scura, lamelle piccole legate con cordino verde mare, argento brunito, cappuccio abbassato. Solo i pezzi nuovi, sul corpo che c'è già.
Uso: python -I ricetta_n.py <cartella mpfb2> <cartella di lavoro> [--lato 1536] [--ao 12]
Poi: guerriero/pesante/esporta.py <lavoro> _n  e  CHI=ninja node guerriero/pesante/finisci.mjs <lavoro>"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import comune_n
rn = comune_n.carica(comune_n.NINJA, 'ricetta.py', 'ricetta_ninja')      # prima il Ninja: imposta braccia, giacca e pittura sue
import forma_n, pittura_n
rp = comune_n.carica(comune_n.PES, 'ricetta.py', 'ricetta_pesante')
def costruisci(dati):
    c, ao, pz = rn.costruisci(dati); vecchi = list(pz); forma_n.crea(c, pz); return c, ao, vecchi, rp.rg.versi([p for p in pz if p.nome.startswith('pes_')])
if __name__ == '__main__': rp.lavora(costruisci, forma_n.resta, '_n', 'ninja_pesante')
