"""I pezzi in più delle armature di serie, per ogni corpo. Prima: node corpo.mjs <lavoro>. Poi: python -I ricetta.py <lavoro> <corpo,corpo…|tutti> [serie,serie…]; infine node finisci.mjs <lavoro> <corpo_serie>…"""
import os, sys, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
import bpy, pezzi
from sarto import Corpo, salva
CODA = dict(guerriero='', guerriera='_f', ninja='_n', ninja_f='_nf', eclissario='_e', eclissario_f='_ef', sciamana='_s', sciamana_f='_sf')
if __name__ == '__main__':
    lav = os.path.abspath(sys.argv[1]); chi = list(CODA) if sys.argv[2] == 'tutti' else sys.argv[2].split(','); quali = [int(q) if q.isdigit() else q for q in sys.argv[3].split(',')] if len(sys.argv) > 3 else [q for q in pezzi.FATTE if isinstance(q, int)]      # '20_cripta' si chiede per nome: solo guerriero e guerriera
    for k in chi:
        for s in quali: t = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); c = Corpo(f'{lav}/{k if isinstance(s, int) and s < 20 else "pesante" + CODA[k]}.corpo'); pz, col = pezzi.FATTE[s](c, k); salva(c, f'{k}_{s}', pz, col, lav); print('  ', round(time.time() - t, 1), 's')
