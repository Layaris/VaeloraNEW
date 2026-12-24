"""python3 art/sorgenti/icone/indice.py : riscrive indice.json leggendo le icone definitive presenti nella cartella."""
import json, os, re
from PIL import Image
D = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../apps/client/public/icone/oggetti'))
def scrivi(D=D):
    r = {}
    for f in sorted(os.listdir(D)):
        m = re.fullmatch(r'([a-z_]+)(?:-(\d+))?\.webp', f)
        if m: l, a = Image.open(os.path.join(D, f)).size; p = 256 if m[1] == 'arco' else 128; r.setdefault(m[1], dict(caselle=[l // p, a // p], varianti=[]))['varianti'].append(dict(file=f, daLivello=int(m[2] or 1)))
    for v in r.values(): v['varianti'].sort(key=lambda x: x['daLivello'])
    t = os.path.join(D, 'indice.json.tmp'); open(t, 'w').write(json.dumps(r, indent=1) + '\n'); os.replace(t, os.path.join(D, 'indice.json')); return r
if __name__ == '__main__': r = scrivi(); print(len(r), 'forme', sum(len(v['varianti']) for v in r.values()), 'icone')
