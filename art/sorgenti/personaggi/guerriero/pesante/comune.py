"""Porta dentro gli attrezzi del Guerriero senza toccarli. Quello che cambia qui vale solo per l'armatura pesante."""
import os, sys
QUI = os.path.dirname(os.path.abspath(__file__)); G = os.path.dirname(QUI)
for p in (G, QUI):
    if p not in sys.path: sys.path.insert(0, p)
sys.dont_write_bytecode = True
def carica(nome, alias):
    """Un modulo del Guerriero con un altro nome (qui c'è già un file che si chiama uguale)."""
    import importlib.util
    s = importlib.util.spec_from_file_location(alias, os.path.join(G, nome)); m = importlib.util.module_from_spec(s); sys.modules[alias] = m; s.loader.exec_module(m); return m
