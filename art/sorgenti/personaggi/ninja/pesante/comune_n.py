"""Mette in fila gli attrezzi: prima quelli del Ninja, poi la catena dell'armatura pesante del Guerriero. Qui non si tocca niente di loro."""
import os, sys
sys.dont_write_bytecode = True
QUI = os.path.dirname(os.path.abspath(__file__)); NINJA = os.path.dirname(QUI); PES = os.path.abspath(os.path.join(NINJA, '../guerriero/pesante'))
for p in (PES, NINJA, QUI): sys.path.insert(0, p)
import comune      # il suo: rimette davanti Ninja e Guerriero
import importlib.util
def carica(cartella, nome, alias):
    s = importlib.util.spec_from_file_location(alias, os.path.join(cartella, nome)); m = importlib.util.module_from_spec(s); sys.modules[alias] = m; s.loader.exec_module(m); return m
