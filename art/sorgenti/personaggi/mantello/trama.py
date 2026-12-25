# La stoffa del Mantello del Viandante Senza Nome: lana di viaggio, toppe cucite a mano, orlo consumato. Nessun segno e nessuno stemma, apposta.
# python3 trama.py <cartella di uscita>   ->   mantello_colore.webp (con il ritaglio dell'orlo) e mantello_rilievo.webp
# Alto 3/4: il telo (u da spalla a spalla, v dall'alto in basso). Basso 1/4: mantellina e cappuccio (u attorno al collo).
import sys
import numpy as np
from PIL import Image, ImageDraw
N, TELO = 1024, 768
r = np.random.default_rng(11)
def nuvole(h, w, passo, ottave=4):
    e = np.zeros((h, w)); a = 1.0; t = 0
    for o in range(ottave):
        p = max(2, passo >> o); g = r.random((h // p + 3, w // p + 3)).astype(np.float32)
        im = Image.fromarray(g).resize(((w // p + 3) * p, (h // p + 3) * p), Image.BICUBIC); e += a * np.asarray(im)[:h, :w]; t += a; a *= .5
    return e / t
def sfuma(a, s):
    k = np.exp(-.5 * (np.arange(-int(3 * s + 1), int(3 * s + 1) + 1) / s) ** 2); k /= k.sum(); m = len(k) // 2; a = np.pad(a.astype(np.float32), m, mode='edge')
    a = np.apply_along_axis(np.convolve, 0, a, k, 'valid'); return np.apply_along_axis(np.convolve, 1, a, k, 'valid')
y, x = np.mgrid[0:N, 0:N].astype(np.float32)
# saia: righine diagonali, un filo più chiaro e uno più scuro, mai uguali
filo = np.sin((x + y) * np.pi / 2.5 + 2.2 * nuvole(N, N, 24, 2)) * .5 + .5
fibra = nuvole(N, N, 6, 2); macchie = nuvole(N, N, 160, 5); lunghe = np.asarray(Image.fromarray(r.random((N, N // 6)).astype(np.float32)).resize((N, N), Image.BICUBIC))
alt = .16 * filo + .7 * fibra + .5 * lunghe
lana = np.array([49, 51, 57], np.float32) / 255; chiaro = np.array([88, 86, 84], np.float32) / 255; terra = np.array([84, 71, 56], np.float32) / 255
c = lana * (0.78 + .30 * alt[..., None] + .34 * (macchie[..., None] - .5))
def mischia(col, k): 
    global c; k = np.clip(k, 0, 1)[..., None]; c = c * (1 - k) + col * k
v = y / TELO; telo = y < TELO; b = (y - TELO) / (N - TELO)
# scolorito dal sole in alto, sporco di strada in basso
mischia(chiaro * (.8 + .3 * alt[..., None]), telo * .30 * np.clip(1 - v * 3, 0, 1) * (.4 + macchie))
mischia(terra * (.7 + .5 * alt[..., None]), telo * np.clip((v - .74) / .26, 0, 1) ** 1.5 * (.30 + 1.0 * nuvole(N, N, 70, 4)) * .95)
# toppe
dis = Image.new('L', (N, N), 0); cuc = Image.new('L', (N, N), 0); dd, dc = ImageDraw.Draw(dis), ImageDraw.Draw(cuc); tinte = np.zeros((N, N), np.int32)
def tratti(p, q, passo=13, lungo=7, sp=2):
    p, q = np.array(p, float), np.array(q, float); L = np.hypot(*(q - p)); n = int(L / passo)
    for i in range(n):
        a = p + (q - p) * (i * passo + r.uniform(0, 5)) / L; e = a + (q - p) / L * lungo * r.uniform(.7, 1.2) + r.uniform(-1.2, 1.2, 2); dc.line([tuple(a), tuple(e)], fill=int(r.integers(190, 255)), width=sp)
for k, (cx, cy, w, h, g) in enumerate([(300, 430, 118, 96, -.12), (742, 585, 92, 120, .16), (610, 250, 70, 58, .3)]):
    R = np.array([[np.cos(g), -np.sin(g)], [np.sin(g), np.cos(g)]]); f = [R @ (np.array(p) + r.uniform(-9, 9, 2)) + (cx, cy) for p in [(-w / 2, -h / 2), (w / 2 + 6, -h / 2 + 4), (w / 2, h / 2), (-w / 2 - 4, h / 2 - 5)]]
    m = Image.new('L', (N, N), 0); ImageDraw.Draw(m).polygon([tuple(p) for p in f], fill=255); dd.polygon([tuple(p) for p in f], fill=255); tinte[np.asarray(m) > 0] = k + 1
    dentro = [(p - (cx, cy)) * .88 + (cx, cy) for p in f]
    for i in range(4): tratti(dentro[i], dentro[(i + 1) % 4], 12, 6)
toppa = sfuma(np.asarray(dis) / 255., 1.2)
for k, col in enumerate([(74, 64, 54), (46, 48, 60), (80, 74, 72)]):
    mischia(np.array(col, np.float32) / 255 * (.72 + .45 * (.6 * (np.sin(x * np.pi / 3) * np.sin(y * np.pi / 3) * .5 + .5) + .5 * fibra)[..., None]), (tinte == k + 1) * .92)
c *= (1 - .45 * np.clip(sfuma(np.asarray(dis) / 255., 7) - toppa, 0, 1))[..., None]                       # ombra attorno alla toppa
# orli: ripiego cucito, due file di filo chiaro
ORLO = 26
for yy in (TELO - 74, TELO - 60): tratti((0, yy), (N, yy))
for xx in (22, N - 23): tratti((xx, 0), (xx, TELO - 60))
for yy in (N - 26, N - 38): tratti((0, yy), (N, yy))
filoc = sfuma(np.asarray(cuc) / 255., .7); mischia(np.array([142, 134, 118], np.float32) / 255 * (.8 + .4 * fibra[..., None]), filoc * .5)
piega = np.exp(-((y - (TELO - 84)) / 3.) ** 2) * telo + np.exp(-((y - (N - 47)) / 3.) ** 2); c *= (1 - .35 * piega)[..., None]
# orlo sfrangiato: denti lunghi e corti, fili che pendono
bordo = TELO - 14 - 26 * nuvole(N, N, 90, 3)[300] - 9 * r.random(N) - 34 * np.clip(nuvole(N, N, 60, 2)[600] - .72, 0, 1) * 6
fili = np.zeros(N); 
for i in r.integers(0, N - 2, 120): fili[i:i + 2] = r.uniform(8, 26)
a = np.where(telo, y < np.minimum(bordo + fili, TELO - 4), y < N - 5 - 4 * r.random(N))
usura = telo * np.exp(-np.clip(bordo[None] - y, 0, 99) / 9.); mischia(chiaro * 1.05, usura * .55)
c = np.clip(c, 0, 1)
h = alt * .5 + toppa * 1.1 + filoc * 1.0 - piega * 1.2 + .8 * nuvole(N, N, 40, 3); h = sfuma(h, .6)
gx, gy = np.gradient(h, axis=1), np.gradient(h, axis=0); n = np.dstack([-gx * 1.5, gy * 1.5, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
dove = sys.argv[1]; im = np.dstack([(c * 255), a * 255.]).astype(np.uint8)
Image.fromarray(im, 'RGBA').save(f'{dove}/mantello_colore.webp', quality=82, method=6); Image.fromarray(((n * .5 + .5) * 255).astype(np.uint8)).save(f'{dove}/mantello_rilievo.webp', quality=78, method=6)
