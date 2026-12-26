"""Le armi delle prime sei serie (dati/oggetti.json): 1 Viandante, 5 Borgo, 10 Cacciatore, 15 Predoni, 20 Tumuli, 26 Braci. Un file per tipo d'arma, una funzione per serie; cripta.py: i rari della Cripta.
Uso: python -I ricetta.py <cartella di lavoro> <tipo> [serie,serie…]     poi node finisci.mjs <cartella di lavoro> <tipo_serie>…"""
import os, sys, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
import importlib, bpy
from attrezzi import stampa, QUI
sys.path.insert(0, QUI)      # prima i disegni di questa cartella: anche altrove c'è uno spadone.py
if __name__ == '__main__':
    lav, tipo = os.path.abspath(sys.argv[1]), sys.argv[2]; os.makedirs(lav, exist_ok=True); m = importlib.import_module(tipo); quali = [q if tipo == 'cripta' else int(q) for q in sys.argv[3].split(',')] if len(sys.argv) > 3 else list(m.FATTE)
    for s in quali: t = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); q = m.FATTE[s](); stampa(s if tipo == 'cripta' else f'{tipo}_{s}', *q[:3], lav, getattr(m, 'LATO', 1024), *q[3:]); print('  ', round(time.time() - t, 1), 's')
