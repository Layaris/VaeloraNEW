"""Le misure del corpo della Guerriera per chi adatta altri pezzi (armature, vesti): scrive campo.npz (di quanto si sposta ogni punto della pelle dal corpo maschile al suo) e misure.json.
Uso: python -I misure.py <cartella mpfb2>
Per un pezzo già fatto sul Guerriero: `import adatta; adatta.vesti(adatta.Campo.leggi(), pezzo)` dopo averlo dipinto; le parti rigide si dichiarano in adatta.RIGIDI.
Poi, tutti insieme: `adatta.aderisci(pezzi)` se ci sono falde sui calzoni, e per ultimo `adatta.accorcia(ossa, pezzi)`: le sue clavicole e braccia sono più corte di quelle del Guerriero. Tutto è nelle misure dello scheletro comune:
l'altezza vera la dà il nodo 'scheletro' (scala .94) solo nel file finale."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import comune, bpy
import numpy as np
import volto; _v = volto; sys.modules['volto'] = comune.carica('volto.py', 'volto_m'); uomo = comune.carica('corpo.py', 'corpo_m'); sys.modules['volto'] = _v
import corpo, vestiti, adatta
bpy.ops.wm.read_factory_settings(use_empty=True); a = vestiti.Corpo(*uomo.crea_corpo(sys.argv[1])[:2]); b = vestiti.Corpo(*corpo.crea_corpo(sys.argv[1])[:2]); z_ = adatta.Campo.zone(a.w); campo = adatta.Campo(a.v, b.v, b.f, z_); campo.scrivi()
def fette(v):
    out = {}
    for n, z in dict(collo=1.575, spalle=1.500, petto=1.400, sotto_petto=1.320, vita=1.200, fianchi=1.020).items(): k = (np.abs(v[:, 2] - z) < .012) & (z_ != 1); q = v[k]; out[n] = dict(z=z, mezza_larghezza=round(float(np.abs(q[:, 0]).max()), 4), davanti=round(float(q[:, 1].min()), 4), dietro=round(float(q[:, 1].max()), 4))
    return out
json.dump(dict(scala_nodo_scheletro=corpo.SCALA_CORPO, nota='metri nelle misure dello scheletro comune, y negativo davanti; pelle, senza vestito', guerriero=fette(a.v), guerriera=fette(b.v), oltre_la_pelle='adatta.forme: vita -5,5%, falde -10,5% in basso, gambe e stivali -9% attorno alla gamba, dietro il bacino -2,4 cm, drago della cintura x0,88; fianchi -2,2 cm per lato; poi adatta.accorcia: ' + ', '.join(f'{k} x{v}' for k, v in adatta.CORTE.items())), open(os.path.join(comune.QUI, 'misure.json'), 'w'), ensure_ascii=False, indent=1)
