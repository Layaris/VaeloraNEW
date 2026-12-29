"""Attrezzi delle armi di serie: lastre tagliate su un contorno qualsiasi (lame, guardie, ornamenti), ciuffi, denti, strisce, tornio; pittura con occlusione vera e una mappa a parte per quello che arde.
Come nelle altre armi: origine nel pugno, ferro verso +Z, piatto nel piano XZ, filo verso +X. Metri."""
import math, os, sys
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(QUI, '../../personaggi/guerriero')); sys.dont_write_bytecode = True
import bpy
import numpy as np
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt
from geo import *
import disegni, trama, scultura, pittura, ricetta as rg
from trama import hx, mix
PI = math.pi
# ------------------------------------------------------------------ contorni
def giro(*tratti):
    """Contorno chiuso da tratti: ('c', punti, n) curva morbida, ('s', punti) spezzata. Punti (x, z)."""
    out = []
    for t in tratti: q = curva(np.asarray(t[1], float), t[2]) if t[0] == 'c' else np.asarray(t[1], float); out.append(q)
    P = np.vstack(out); k = np.linalg.norm(P - np.roll(P, 1, 0), axis=1) > 2e-4; P = P[k]; return P if area(P) > 0 else P[::-1]
def area(P): x, y = P.T; return .5 * float((x * np.roll(y, -1) - np.roll(x, -1) * y).sum())
def specchio(P):
    """Mezzo contorno (x >= 0, dal basso all'alto) reso intero."""
    P = np.asarray(P, float); Q = P[::-1] * [-1, 1]; Q = Q[np.abs(Q[:, 0]) > 1e-6]; T = np.vstack([P, Q]); return T if area(T) > 0 else T[::-1]
def dentella(P, passo, alto, verso=.5, da=0, a=1):
    """Una linea con i denti di sega sul lato sinistro di chi la percorre. verso: dove sta la punta del dente, 0..1."""
    P = np.asarray(P, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n = max(1, round(L[-1] * (a - da) / passo)); at = lambda s: np.array([np.interp(s, L, P[:, 0]), np.interp(s, L, P[:, 1])]); out = [P[0]] if da > 0 else []
    for i in range(n):
        s0, s1 = [L[-1] * (da + (a - da) * (i + k) / n) for k in (0, 1)]; sp = s0 + (s1 - s0) * verso; T = at(min(sp + 1e-3, L[-1])) - at(max(sp - 1e-3, 0)); T = T / max(np.linalg.norm(T), 1e-9); N = np.array([-T[1], T[0]]); h = alto(i / max(1, n - 1)) if callable(alto) else alto; out += [at(s0), at(sp) + N * h]
    out.append(at(L[-1] * a)); return np.array(out + ([P[-1]] if a < 1 else []))
def dist(Q, C, aperta=False):
    """Distanza dei punti Q (...,2) dal contorno C."""
    A = C[:-1] if aperta else C; B = C[1:] if aperta else np.roll(C, -1, 0); q = np.asarray(Q, float); best = np.full(q.shape[:-1], 9.)
    for a, b in zip(A, B): e = b - a; t = np.clip(((q - a) @ e) / (e @ e + 1e-12), 0, 1); best = np.minimum(best, np.hypot(q[..., 0] - a[0] - t * e[0], q[..., 1] - a[1] - t * e[1]))
    return best
def dentro(Q, *CC):
    q = np.asarray(Q, float); k = np.zeros(q.shape[:-1], bool)
    for C in CC:
        for a, b in zip(C, np.roll(C, -1, 0)): s = (a[1] > q[..., 1]) != (b[1] > q[..., 1]); k ^= s & (q[..., 0] < (b[0] - a[0]) * (q[..., 1] - a[1]) / (b[1] - a[1] + 1e-15) + a[0])
    return k
# ------------------------------------------------------------------ pezzi
def lastra(nome, C, mat, sp=.0045, orlo=.0003, smusso=.010, costole=(), buchi=(), dens=1.0, angolo=26, y=0., dopo=None, **k):
    """Lastra a due facce tagliata sul contorno C: mezzo spessore sp al centro, orlo sul bordo, smusso tra i due (numeri o funzioni di x, z). costole: [(linea aperta, mezzo spessore)]. Ritorna i pezzi: il rovescio usa la pittura del dritto."""
    F = lambda q: q if callable(q) else (lambda x, z: np.full(np.shape(x), float(q))); sp, smusso, orlo = F(sp), F(smusso), F(orlo); C = np.asarray(C, float); C = C if area(C) > 0 else C[::-1]; giri = [C] + [np.asarray(b, float) if area(np.asarray(b, float)) < 0 else np.asarray(b, float)[::-1] for b in buchi]; tutti = giri
    def D(q): return np.min([dist(q, g) for g in tutti], 0)
    V2, E, INT = [], [], []
    for g in giri:
        o = len(V2); n = len(g); a, b = g - np.roll(g, 1, 0), np.roll(g, -1, 0) - g; na, nb = [np.stack([-e[:, 1], e[:, 0]], 1) / np.maximum(np.linalg.norm(e, axis=1, keepdims=True), 1e-9) for e in (a, b)]; m = na + nb; l = np.linalg.norm(m, axis=1, keepdims=True); m = m / np.maximum(l, 1e-6); seno = np.clip((m * na).sum(1), .30, 1); s = smusso(g[:, 0], g[:, 1]); t = s / seno
        for _ in range(26): q = g + m * t[:, None]; no = (D(q) < .86 * np.minimum(s, t * seno)) | ~dentro(q, *giri); t = np.where(no, t * .84, t); 
        q = g + m * t[:, None]; V2 += [*g, *q]; E += [(o + i, o + (i + 1) % n) for i in range(n)] + [(o + n + i, o + n + (i + 1) % n) for i in range(n)]; INT.append(m * np.minimum(t, .0016)[:, None])
    fissi = len(V2); quote = {}
    for L, h in costole:
        L = np.asarray(L, float); o = len(V2); V2 += [*L]; E += [(o + i, o + i + 1) for i in range(len(L) - 1)]; hh = np.broadcast_to(h, (len(L),))
        for i in range(len(L)): quote[o + i] = float(hh[i])
    v2, _, f, ov, _, _ = delaunay_2d_cdt([Vector(q) for q in V2], E, [], 0, 1e-6); v2 = np.array([tuple(q) for q in v2]); d = D(v2); s = np.maximum(smusso(v2[:, 0], v2[:, 1]), 1e-6); o_, p_ = orlo(v2[:, 0], v2[:, 1]), sp(v2[:, 0], v2[:, 1]); h = o_ + (p_ - o_) * np.clip(d / s, 0, 1)
    for i, og in enumerate(ov):
        for q in og:
            if q in quote: h[i] = quote[q]
    f = [tuple(q) for q in f]; ce = np.array([v2[list(q)].mean(0) for q in f]); k_ = dentro(ce, *giri); f = [q for q, i in zip(f, k_) if i]; usati = sorted({i for q in f for i in q}); m = {i: j for j, i in enumerate(usati)}; v2, h = v2[usati], h[usati]; f = [tuple(m[i] for i in q) for q in f]
    x0, z0 = v2.min(0); uv = np.stack([v2[:, 1] - z0, v2[:, 0] - x0], 1); fr = Pezzo(nome + '_a', np.stack([v2[:, 0], y - h, v2[:, 1]], 1), f, uv, mat, dens=dens, angolo=angolo, **k); orienta(fr, np.tile(V(0, -1, 0), (len(v2), 1))); re = Pezzo(nome + '_b', np.stack([v2[:, 0], y + h, v2[:, 1]], 1), [q[::-1] for q in fr.f], uv.copy(), mat, dens=dens, angolo=angolo, gemello=fr, **k)
    fr.extra.update(giri=giri, x0=x0, z0=z0, smusso=smusso); vv, ff, uu = [fr.v], list(fr.f), [fr.uv]; n0 = len(fr.v)      # i fianchi: usano i colori del bordo
    for g, i_ in zip(giri, INT):
        w = orlo(g[:, 0], g[:, 1])
        if w.max() < .0006: continue
        n = len(g); a = np.stack([g[:, 0], y - w, g[:, 1]], 1); b = np.stack([g[:, 0], y + w, g[:, 1]], 1); u = np.stack([g[:, 1] + i_[:, 1] - z0, g[:, 0] + i_[:, 0] - x0], 1); vv += [a, b]; uu += [u, u]; ff += [(n0 + i, n0 + (i + 1) % n, n0 + n + (i + 1) % n, n0 + n + i) for i in range(n)]; n0 += 2 * n
    fr.v, fr.f, fr.uv = np.vstack(vv), ff, np.vstack(uu)
    if dopo:
        for p in (fr, re): p.v = dopo(p.v)
    return [fr, re]
def tubo_(nome, P, r, mat, ns=8, tav=True, **k):
    n = len(P); p = tubo(nome, P, r, mat, ns=ns, **k); m = len(p.v) // n if not k.get('chiuso') else ns + 1; q = len(p.v) // m; p.att['tav'] = np.stack([np.tile(np.linspace(0, 1, m), q), np.repeat(np.linspace(0, 1, q), m)], 1); p.extra['tubo'] = True; return p
def tornio(nome, o, asse, prof, mat, ns=12, dens=1.4, angolo=48, schiaccia=1., **k):
    """Pezzo tornito attorno all'asse: prof = [(quota, raggio)]. schiaccia: lungo Y."""
    o, asse = np.asarray(o, float), norm(np.asarray(asse, float)); e1 = norm(np.cross(asse, V(0, 1, .001) if abs(asse[1]) < .9 else V(1, 0, 0))); e2 = np.cross(asse, e1); th = np.linspace(0, 2 * PI, ns + 1); G = np.array([o + asse * h + (e1 * np.cos(th)[:, None] + e2 * np.sin(th)[:, None]) * r for h, r in prof]); G[..., 1] = o[1] + (G[..., 1] - o[1]) * schiaccia; p = griglia(nome, G, mat, dens=dens, angolo=angolo, **k); orienta(p, (G - o - asse * np.array([h for h, _ in prof])[:, None, None]).reshape(-1, 3)); p.att['tav'] = np.stack([np.tile(th / (2 * PI), len(prof)), np.repeat(np.linspace(0, 1, len(prof)), ns + 1)], 1); return p
def manico(z0, z1, r=.0148, mat='manico', ns=9, gonfia=.0016, n=9, schiaccia=.80, dens=1.1, piega=0.):
    z = np.linspace(z0, z1, n); u = np.linspace(0, 1, n); return tubo_('manico', np.stack([piega * np.sin(u * PI), 0 * z, z], 1), r + gonfia * np.sin(u * PI), mat, ns=ns, schiaccia=schiaccia, su=(1, 0, 0), dens=dens)
def anello(nome, z, r, alto, mat, ns=10, schiaccia=.85, gemello=None, x=0.):
    p = tornio(nome, (x, 0, z), (0, 0, 1), [(-alto, r * .80), (-alto * .72, r), (alto * .72, r), (alto, r * .80)], mat, ns, schiaccia=schiaccia, dens=.9); 
    if gemello is not None: gem(p, gemello)
    return p
def gem(p, capo): p.gemello = capo.gemello or capo; c = p.gemello; p.uv = (p.uv - p.uv.min(0)) / np.maximum(np.ptp(p.uv, axis=0), 1e-6) * np.ptp(c.uv, axis=0); return p
def dente(nome, o, verso, lungo, r, mat='osso', piega=(0, 0, 0), ns=6, n=5, capo=None, dens=1.3):
    """Dente o corno: cono curvo dalla base o. piega: spostamento della punta."""
    q = np.linspace(0, 1, n); P = np.asarray(o, float) + norm(np.asarray(verso, float)) * (q * lungo)[:, None] + np.asarray(piega, float) * (q ** 2)[:, None]; p = tubo_(nome, P, r * (1 - q ** 1.5) ** .8 + .0002, mat, ns=ns, su=(0, 1, 0) if abs(norm(np.asarray(verso, float))[1]) < .8 else (1, 0, 0), dens=dens, angolo=60); return gem(p, capo) if capo is not None else p
def ciuffi(nome, o, asse, r, lungo, quanti, giri=2, mat='pelo', seme=1, apre=.45, w=.012, schiaccia=.8, dens=.9, scarto=.35):
    """Un collare di pelliccia: ciuffi a punta che scendono lungo l'asse, in giri sovrapposti."""
    rs = np.random.RandomState(seme); asse = norm(np.asarray(asse, float)); e1 = V(1, 0, 0); e2 = V(0, 1, 0); out = []; capo = None
    for g in range(giri):
        for i in range(quanti):
            a = (i + .5 * g + rs.uniform(-.2, .2)) / quanti * 2 * PI; d = e1 * math.cos(a) + e2 * math.sin(a) * schiaccia; L = lungo * rs.uniform(1 - scarto, 1.1) * (1 - .22 * g); q = np.linspace(0, 1, 4); b = np.asarray(o, float) + d * r - asse * g * lungo * .28; P = b + asse * (q * L)[:, None] + d * (apre * L * (q * 1.15 - q ** 2 * .75))[:, None] + rs.uniform(-.10, .10, 3) * L * (q ** 2)[:, None]
            p = tubo_(f'{nome}{g}_{i}', P, w * np.array([.75, 1.05, .72, .03]) * rs.uniform(.85, 1.2), mat, ns=5, schiaccia=.55, su=np.cross(asse, d), dens=dens, angolo=80)
            if capo is not None and (len(out) % 3): gem(p, capo)
            else: capo = p
            out.append(p)
    return out
def striscia(nome, P, w, mat, su=(0, 1, 0), sfilata=.02, seme=1, sp=.0011, dens=1.0, nu=3):
    """Benda o nastro: striscia lungo P (n,3), larga w (numero o lista), con la fine strappata. su: verso della faccia."""
    P = np.asarray(P, float); n = len(P); T = norm(np.gradient(P, axis=0)); S = norm(np.cross(np.broadcast_to(np.asarray(su, float), T.shape), T)); w = np.broadcast_to(np.asarray(w, float), (n,)); u = np.linspace(-.5, .5, nu); G = P[:, None] + S[:, None] * (u[None] * w[:, None])[..., None]; rs = np.random.RandomState(seme); G[-1] += T[-1] * (rs.uniform(-1, .4, nu) * sfilata)[:, None]; p = griglia(nome, G, mat, dens=dens, angolo=80); p.att['tav'] = np.stack([np.tile(u + .5, n), np.repeat(np.linspace(0, 1, n), nu)], 1); return doppio(p, sp)
def ellisse(cx, cz, rx, rz, n=20, a0=0): a = np.linspace(0, 2 * PI, n, endpoint=False) + a0; return np.stack([cx + np.cos(a) * rx, cz + np.sin(a) * rz], 1)
def spirale(o, r0, r1, giri, n, a0=0., verso=1): t = np.linspace(0, 1, n); a = a0 + verso * t * giri * 2 * PI; r = r0 + (r1 - r0) * t ** .85; return np.stack([o[0] + np.cos(a) * r, 0 * a + o[1], o[2] + np.sin(a) * r], 1)
def muovi(pz, f):
    for p in pz: p.v = f(p.v)
    return pz
# ------------------------------------------------------------------ pittura
RAMPE, ARG = pittura.RAMPE, pittura.ARGENTO
def tavolozza(nome, r, chiaro): RAMPE[nome], ARG[nome] = r, chiaro
tavolozza('ferro1', ('#17171A', '#3F4044', '#777A7E', '#A9ACAD'), '#DDE0DF'); tavolozza('acciaio', ('#1A1C1F', '#4A5056', '#8B9398', '#C0C6C8'), '#F0F3F2'); tavolozza('rame', ('#190E0A', '#51342A', '#925F49', '#C79478'), '#F4D6C2')
tavolozza('brunito', ('#0E0E0F', '#2B2B2D', '#56575A', '#8D8F91'), '#C3C5C4'); tavolozza('nero', ('#0A0A0B', '#1B1B1D', '#363638', '#5E5D5E'), '#A9A7A5'); tavolozza('bronzo_a', ('#13100A', '#3F3322', '#786240', '#AC9164'), '#E6D6AC'); tavolozza('scoria', ('#0B0808', '#1E1818', '#3B302E', '#5C4A44'), '#A08A7C'); tavolozza('ottone_', ('#1A1006', '#553A19', '#9C7434', '#D0A65A'), '#F4DDA6')
def di(r):
    """Distanza di ogni pixel dal contorno della lastra."""
    if not hasattr(r, '_d'): Q = np.stack([r.P[..., 0], r.P[..., 2]], -1) if 'piano' not in r.p.att else np.stack([r.p.Amap['piano'][..., 0], r.p.Amap['piano'][..., 1]], -1); r._d = np.min([dist(Q, g) for g in r.p.extra['giri']], 0)
    return r._d
def fianco(pz):
    """Da un disegno di piatto (x = avanti, z = alto) a un pezzo di fianco: avanti diventa -Y, lo spessore X. Le lastre ricordano il loro piano."""
    for p in pz:
        if 'giri' in p.extra: p.att['piano'] = p.v[:, [0, 2]].copy()
        p.v = np.stack([p.v[:, 1], -p.v[:, 0], p.v[:, 2]], 1)
    return pz
def riflesso(pz):
    """Gli stessi pezzi dall'altra parte (x cambiato di segno), con la stessa pittura."""
    out = []
    for p in pz: q = p.specchia(p.nome + '_s'); q.gemello = p.gemello or p; out.append(q)
    return out
def gira_z(pz, a):
    c, s = math.cos(a), math.sin(a)
    for p in pz: p.v = np.stack([p.v[:, 0] * c - p.v[:, 1] * s, p.v[:, 0] * s + p.v[:, 1] * c, p.v[:, 2]], 1)
    return pz
def copie(capi, nuovi):
    """I pezzi nuovi usano la pittura dei capi, uno a uno."""
    for a, b in zip(capi, nuovi): b.gemello = a.gemello or a
    return nuovi
def xz(r): return (r.V + r.p.extra['x0'], r.U + r.p.extra['z0']) if 'x0' in r.p.extra else (r.P[..., 0], r.P[..., 2])
def tav(r): return (r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]) if 'tav' in r.p.att else (r.V / r.H, r.U / r.W)
def segno(r, linee, sp=.0016, chiuse=False, piene=False):
    """Disegno di linee date in (x, z) sulla lastra: 0..1."""
    f = r.foglio(); x0, z0 = r.p.extra['x0'], r.p.extra['z0']
    for l in linee: l = np.asarray(l, float); q = [(z - z0, x - x0) for x, z in l]; (f.area(q) if piene else f.linea(q, sp, chiuse))
    return f.mappa()
def fondi(d, k, f):
    for q in 'chrm': d[q] = mix(d[q], k[q], f) if q == 'c' else d[q] * (1 - f) + k[q] * f
    return d
def lamaio(r, pal='acciaio', filo=.010, chiaro=None, base=.52, velo=.5, met=.92, ruv=.25, seme=1, battuto=0., passo=60, pulito=0.):
    """Ferro di lama: righe della mola lungo il pezzo, velature oblique, martellate se servono, filo lucido vicino al bordo. pulito 0..1: niente nuvole, solo grana fine della mola e una riga chiara netta sul filo."""
    x, z = xz(r); d_ = di(r) if 'giri' in r.p.extra else np.full(r.U.shape, 1.); lun = trama.ridim(np.random.RandomState(seme + 3).rand(max(8, int(r.H / .0009)), 24), r.h, r.w); mac, fin = r.n(.05, 4), r.n(.008, 3); gra = trama.graffi(r.h, r.w, int(r.W * r.H * 5000), .035 * r.ppm, s=5 + seme); lun = lun * (1 - pulito) + pulito * trama.ridim(np.random.RandomState(seme + 4).rand(max(8, int(r.H / .00045)), max(24, int(r.W / .035))), r.h, r.w); mac = .5 + (mac - .5) * (1 - .9 * pulito); velo *= 1 - .8 * pulito; vel = np.interp((z * .9 + x) * passo + 3 * r.n(.06, 2), np.arange(160), np.random.RandomState(9 + seme).rand(160)); t = np.clip(base + .10 * (lun - .5) + .34 * (mac - .5) + velo * .6 * (vel - .5) + .12 * (fin - .5) + .12 * gra, 0, 1); h = lun * .00006 - gra * .0001 + (mac - .5) * .0004
    if battuto:
        rs = np.random.RandomState(seme); n = int(r.W * r.H / .00032); b = np.zeros(r.U.shape); q = np.stack([rs.uniform(0, r.W, n), rs.uniform(0, r.H, n), rs.uniform(.008, .015, n)], 1)
        for u, v, w in q: M = r.p.margine; x0, x1, y0, y1 = [int(max(0, k * r.ppm + M)) for k in (u - w, u + w, v - w, v + w)]; s = np.s_[y0:y1, x0:x1]; e = np.hypot(r.U[s] - u, r.V[s] - v) / w; b[s] = np.where(e < 1, np.minimum(b[s], -(1 - e * e)), b[s])
        h = h + b * .0011 * battuto; t = np.clip(t + (b - disegni.sfoca(b, .004 * r.ppm)) * .30 * battuto, 0, 1)
    c = pittura.rampa(t, pal); d = dict(c=c, h=h, r=np.clip(ruv + .20 * (1 - t) + .10 * (fin - .5), .22, .9), m=np.full(t.shape, met))
    if filo:
        # la molatura del filo: lo stesso ferro, più chiaro e più lucido, coi graffi della cote di traverso e il confine che ondeggia. Mai una riga bianca intera attorno alla lama: sembrava il contorno di un disegno (29/12)
        q = d_ + filo * (.26 * (r.n(.040, 3) - .5) + .12 * (r.n(.007, 3) - .5)); f = liscio(filo * 1.05, filo * .62, q); cote = trama.ridim(np.random.RandomState(seme + 6).rand(max(40, int(r.W / .0011)), max(6, int(r.H / .006))).T, r.h, r.w); ch = hx(chiaro or ARG[pal])
        d['c'] = mix(d['c'], ch, f * (.24 + .26 * cote)); d['r'] = np.clip(d['r'] - .10 * f + .08 * f * (cote - .5), .2, 1); con = np.exp(-((q - filo * .84) / (filo * .10 + .0003)) ** 2); d['c'] = d['c'] * (1 - .16 * con)[..., None]
        # la lama è appena bombata: così il riflesso del cielo la attraversa e corre quando la mano gira, invece di essere una tinta unita
        me = max(float(np.percentile(d_, 97)), filo * 1.5); d['h'] = d['h'] + np.sin(np.clip(d_ / me, 0, 1) * PI / 2) * me * .085
        vivo = np.clip(r.n(.018, 3) * 2.6 - .75, 0, 1); s = liscio(.0021, .0004, d_) * vivo; d['c'] = mix(d['c'], ch, s * .60); tac = liscio(.0042, .0010, d_) * np.clip(r.n(.0045, 2) * 6 - 4.3, 0, 1); d['c'] = d['c'] * (1 - .55 * tac)[..., None]; d['h'] = d['h'] - .0005 * tac
    return d
def met(r, pal='ferro1', H=None, alto=.0016, base=.54, m=.80, ruv=.40, contr=.7):
    """Metallo di guardie, anelli e campane: come quello dei personaggi, con meno macchie. H: rilievo 0..1."""
    base = base + (.11 if pal == 'rame' else 0); H = np.full(r.U.shape, .5) if H is None else .5 + .45 * (H - .5); f, g, q = r.n(.0040, 3) - .5, r.n(.040, 3), r.n(.012, 4) - .5; de = (H - disegni.sfoca(H, .010 * r.ppm)) * 5.5 + (H - disegni.sfoca(H, .035 * r.ppm)) * 2.4; h = H * alto + f * .00012 + q * .0003; su, giu = pittura.consumo(h, r); sg = trama.graffi(r.h, r.w, int(r.W * r.H * 9000), .02 * r.ppm, s=int(r.w) + 5)
    t = np.clip(base + de * contr + f * .08 + (g - .5) * .22 + q * .10, 0, 1); us = np.clip(su * .9 + sg * .20 * t, 0, 1); sp = np.clip(giu * .8 + np.clip(.36 - g, 0, 1) * .6 * (1 - su), 0, 1); c = mix(pittura.rampa(t, pal), hx('#0B0705'), sp * .7); c = mix(c, hx(ARG[pal]), us * .7); return dict(c=c, h=h - sg * .0001, r=np.clip(ruv + .2 * sp - .14 * us + .10 * f, .28, .95), m=np.clip(m * (1.05 - .6 * sp) + .2 * us, 0, 1))
def orlato(r, d, pal, largo=.005, alto=.0012, base=.62):
    """Cornice di metallo lungo il contorno della lastra."""
    e = di(r); f = liscio(largo, largo - .0008, e); k = met(r, pal, .5 + .45 * np.sqrt(np.clip(1 - ((e - largo * .45) / (largo * .55)) ** 2, 0, 1)), .0010, base); d['c'] = d['c'] * (1 - .5 * liscio(largo + .003, largo, e) * (1 - f))[..., None]; fondi(d, k, f); d['h'] = d['h'] + f * alto; return d
def scava(d, r, f, prof=.0012, col='#0E0B0A', k=.75):
    """Incisione: f 0..1."""
    s = disegni.sfoca(f, .7); d['c'] = mix(d['c'], hx(col), np.clip(s * k, 0, 1)); d['h'] = d['h'] - s * prof; o = np.clip(disegni.sfoca(f, .0014 * r.ppm) - s, 0, 1); d['c'] = d['c'] * (1 + .35 * o)[..., None]; d['m'] = d['m'] * (1 - .6 * s); return d
def macchia(d, r, col, quanto=.5, scala=.03, m=.0, ruv=.85, dove=1., alto=.0, col2=None):
    """Ruggine, verderame, fuliggine: chiazze con il bordo mangiato."""
    q = r.n(scala, 4) * .75 + r.n(scala * .18, 3) * .25; f = np.clip((q - (1 - quanto)) * 5 + .5, 0, 1) * dove; c = r.pieno(col) * (.75 + .5 * r.n(scala * .12, 3))[..., None]; c = mix(c, r.pieno(col2), r.n(scala * .4, 3)) if col2 else c; d['c'] = mix(d['c'], c, f); d['m'] = d['m'] * (1 - f) + m * f; d['r'] = d['r'] * (1 - f) + ruv * f; d['h'] = d['h'] + f * alto; return d
def cavo(d, r, scala=.004):
    """Quanto un punto sta in un incavo del rilievo: 0..1."""
    h = d['h']; return np.clip((disegni.sfoca(h, scala * r.ppm) - disegni.sfoca(h, .0006 * r.ppm)) / .0007, 0, 1)
def verderame(d, r, forza=.6, scala=.03):
    """Verderame: nasce negli incavi e cola a chiazze."""
    q = r.n(scala, 4); e = di(r) if 'giri' in r.p.extra else 1.; f = np.clip(cavo(d, r) * 1.1 + (q - .56) * 3.2 * forza, 0, 1) * np.clip(1.7 * r.n(scala * .15, 3) - .1, 0, 1); f = f * (1 - .75 * liscio(.005, .001, e)) if np.ndim(e) else f; c = mix(r.pieno('#2F6E5C'), r.pieno('#7DBBA0'), np.clip(r.n(.006, 3) * 1.6 - .3, 0, 1)); d['c'] = mix(d['c'], c, f * .92); d['m'] = d['m'] * (1 - .9 * f); d['r'] = np.clip(d['r'] + .4 * f, 0, .95); d['h'] = d['h'] + f * .0002; return d
def _celle(U, V_, passo, seme):
    """Distanza dai confini di una piastrella irregolare (Voronoi), in unità di passo."""
    from scipy.spatial import cKDTree
    rs = np.random.RandomState(seme); w, h = U.max() + passo * 2, V_.max() + passo * 2; n = max(4, int((w + 2 * passo) * (h + 2 * passo) / passo ** 2)); P = np.stack([rs.uniform(-2 * passo, w, n), rs.uniform(-2 * passo, h, n)], 1); T = cKDTree(P); q = np.stack([U.ravel(), V_.ravel()], 1); dd, ii = T.query(q, 2); a, b = P[ii[:, 0]], P[ii[:, 1]]; e = b - a; return (np.abs(((a + b) / 2 - q)[..., 0] * e[:, 0] + ((a + b) / 2 - q)[..., 1] * e[:, 1]) / np.maximum(np.linalg.norm(e, axis=1), 1e-9) / passo).reshape(U.shape)
def braci(d, r, passo=.045, dove=1., seme=3, largo=.055, forza=1.):
    """Crepe di brace: nere e larghe fuori, arancio vivo in fondo; attorno il ferro è bruciato. Quello che arde va nella mappa della luce."""
    du, dv = (r.n(.03, 3) - .5) * .035, (r.n(.03, 3) - .5) * .035; e = _celle(r.U + du + .2, r.V + dv + .2, passo, seme); zone = np.clip(r.n(.06, 3) * 5 - 2.1, 0, 1) * dove; w = largo * (.25 + 1.2 * r.n(.02, 3)) * np.clip(zone * 1.4, 0, 1) + 1e-6; k = np.clip(1.25 - e / w, 0, 1) * (zone > .02); al = np.clip(1.2 - e / (w * 3.2), 0, 1) * zone; d['c'] = d['c'] * (1 - .6 * al)[..., None]; d['h'] = d['h'] - k * .0016; caldo = mix(r.pieno('#D8320A'), r.pieno('#FFB648'), np.clip(k * 1.5 - .5, 0, 1)); d['c'] = mix(d['c'], caldo, np.clip(k * 1.3, 0, 1)); d['m'] = d['m'] * (1 - np.clip(k * 1.5, 0, 1)); d['r'] = np.clip(d['r'] + .2 * al, 0, .95); E = caldo ** 1.6 * (k * forza)[..., None] + hx('#7A1804') * (al ** 2 * .16 * forza)[..., None]; d['e'] = np.maximum(d.get('e', 0), E); return d
def orlo_acceso(d, r, largo=.006, forza=1., dove=1., e=None):
    """Orlo bruciato: carbone, poi una riga di brace rotta proprio sul filo."""
    e = di(r) if e is None else e; q = r.n(.012, 3); b = liscio(largo * 2.4, largo * .8, e + (q - .5) * largo) * dove; d['c'] = d['c'] * (1 - .72 * b)[..., None]; k = liscio(largo * .55, .0003, e + (q - .42) * largo * .9) * dove; caldo = mix(r.pieno('#E23A0A'), r.pieno('#FFC05A'), k); d['c'] = mix(d['c'], caldo, k); d['m'] = d['m'] * (1 - k); d['e'] = np.maximum(d.get('e', 0), caldo ** 1.6 * (k * forza)[..., None]); return d
def osso(r, inciso=None, tono='#D9CBAA', lungo='U'):
    """Osso: venature lunghe, giallo nei solchi, scuro nei pori."""
    a, b, c_ = r.n(.03, 3), r.n(.004, 3), r.n(.012, 3); s = trama.ridim(np.random.RandomState(5).rand(max(6, int(r.H / .0012)), 10), r.h, r.w); d = dict(c=r.pieno(tono) * (.80 + .26 * a + .10 * s)[..., None], h=(b - .5) * .0003 + s * .0002, r=.52 + .2 * b, m=0 * a); d['c'] = mix(d['c'], r.pieno('#8A6A42'), np.clip(c_ * 2.6 - 1.35, 0, 1) * .55); po = np.clip(r.n(.0022, 2) * 5 - 3.7, 0, 1); d['c'] = d['c'] * (1 - .5 * po)[..., None]
    if inciso is not None: scava(d, r, inciso, .0010, '#2A1A0E', .9)
    return d
def dente_(r): u, v = tav(r); d = osso(r, None, '#BBA682'); d['c'] = mix(d['c'], r.pieno('#4E3520'), liscio(.55, .0, v) * .80); d['c'] = mix(d['c'], r.pieno('#DCCDAA'), liscio(.60, 1., v) * .40); d['r'] = d['r'] - .14; return d
def legno(r, col='#8A6440', scuro='#5A3C22', lucido=.62):
    v = r.V + .0012 * np.sin(r.U * 40) + .003 * r.n(.06, 2); ve = np.interp(v / .0011 % 97, np.arange(98), np.random.RandomState(4).rand(98)); a = r.n(.05, 3); c = mix(r.pieno(scuro), r.pieno(col), np.clip(.35 + .5 * ve + .7 * (a - .5), 0, 1)); f = trama.graffi(r.h, r.w, int(r.W * r.H * 3000), .02 * r.ppm, s=3); return dict(c=c * (1 - .15 * f)[..., None], h=(ve - .5) * .0002, r=lucido + .15 * (1 - ve) * 0 + .12 * a, m=0 * a)
def pelo(r, col='#7D6A55', scuro='#3A2C20', punta='#CDBDA2'):
    u, v = tav(r); q = np.interp((u * 17 + v * 1.6 + r.n(.03, 2) * 2) % 61, np.arange(62), np.random.RandomState(8).rand(62)); q2 = np.interp((u * 46 + v * 3) % 83, np.arange(84), np.random.RandomState(9).rand(84)); t = .55 * q + .45 * q2; c = mix(r.pieno(scuro), r.pieno(col), np.clip(t * 1.3 - .1, 0, 1)); c = mix(c, r.pieno(punta), liscio(.45, 1., v) * (.35 + .5 * t)); c = c * (.45 + .55 * liscio(0, .35, v))[..., None]; return dict(c=c, h=t * .0014, r=.92 + 0 * t, m=0 * t)
def fasciato(r, col, col2=None, passo=.016, tipo='giro', filo=None, usura=.5, alto=.0014, inclina=.35):
    """Impugnatura fasciata lungo U: 'giro' strisce affiancate, 'croce' losanghe, 'corda' spago fitto."""
    f = trama.cuoio if tipo != 'corda' else (lambda r, c, *a: trama.tela(r, c, .0016, usura=.4))
    if tipo == 'croce':
        d = trama.cuoio(r, col2 or '#15110F', .4, .5); a = np.abs((((r.V + r.U * .75) / passo) % 1) - .5) * 2; b = np.abs((((r.V - r.U * .75) / passo) % 1) - .5) * 2; fa, fb = liscio(.66, .54, a), liscio(.66, .54, b); k = f(r, col, usura, .60); fondi(d, k, np.maximum(fa, fb)); d['h'] = d['h'] + np.maximum(fa, fb) * alto + np.minimum(fa, fb) * alto * .5; return d
    q = (r.U + r.V * inclina * (passo / max(r.H, 1e-3)) * (1 / max(inclina, 1e-3)) if tipo == 'corda' else r.U + r.V * inclina) / passo; a = np.abs((q % 1) - .5) * 2; g = np.sqrt(np.clip(1 - a ** 2, 0, 1)); d = f(r, col, usura, .58); 
    if col2: d['c'] = np.where((np.floor(q) % 2 < 1)[..., None], d['c'], f(r, col2, usura, .58)['c'])
    d['c'] = d['c'] * (.42 + .62 * g)[..., None]; d['h'] = d['h'] + g * alto
    if filo: s = np.clip(1.2 - np.abs(a - .55) / .10, 0, 1) * ((r.V / .0045 + q * 3) % 1 < .55); d['c'] = mix(d['c'], hx(filo), s * .8)
    return d
def benda(r, col='#7C312B', scuro='#42191A', sporco=.7):
    d = trama.tela(r, col, .0018, usura=.6, col2=scuro, filo=.10); macchia(d, r, '#1E1210', .30 * sporco * 2 * .7, .02, 0, .9); e = np.minimum(r.V, r.H - r.V); fr = np.clip(1.3 - e / .0016, 0, 1) * (.5 + .5 * np.sin(r.U * 2400)); d['c'] = d['c'] * (1 - .35 * fr)[..., None]; return d
def borchia(d, r, punti, raggio, pal='rame', alto=.0024):
    """Teste di chiodo dipinte: punti in (U, V)."""
    f, q = np.zeros(r.U.shape), np.full(r.U.shape, 9.)
    for x, y in punti: q = np.minimum(q, np.hypot(r.U - x, r.V - y) / raggio)
    f = np.sqrt(np.clip(1 - q * q, 0, 1)); k = met(r, pal, .35 + .6 * f, .0004, .60, .75, .38); d['c'] = d['c'] * (1 - .6 * liscio(1.7, 1., q) * (q > 1))[..., None]; fondi(d, k, liscio(1.05, .95, q)); d['h'] = d['h'] + f * alto; return d
# ------------------------------------------------------------------ dal disegno al file
PER_LUNGO = ('manico', 'benda', 'laccio', 'corda', 'rosso')
def stampa(nome, pz, colori, nodi, lav, lato=1024, altri=None):
    """Rasterizza, dipinge con l'occlusione, scrive il glb grezzo. L'immagine è larga il doppio di quanto è alta. altri: {nodo: pezzi} da scrivere come oggetti a parte con la stessa tavola (la freccia), dipinti di lato per non farsi ombra."""
    altri = altri or {}; base = pz
    for i, q in enumerate(altri.values()): muovi(q, lambda v: v + V(3 * (i + 1), 0, 0)); pz = pz + q
    for p in pz: p.pesi = {'x': np.ones(len(p.v))}
    alto = lato // 2; pp = [p for p in pz if p.gemello is None]
    for p in pz: c = p.gemello or p; p.dritto = bool(np.ptp(c.uv[:, 1]) > 1.6 * np.ptp(c.uv[:, 0]))
    for p in pz:      # impugnature e legature: U corre lungo il pezzo, così le fasce girano attorno
        if 'x0' not in p.extra and (p.mat in PER_LUNGO or p.extra.get('tubo') and p.dritto): p.uv = p.uv[:, ::-1].copy()
    for p in pp:
        p.uv = p.uv - p.uv.min(0); p.dim = np.maximum(p.uv.max(0), 1e-3)
    for p in pz:
        if p.gemello is not None: p.uv = p.uv - p.uv.min(0)
    def posa(k):
        for p in pp: p._pm = min(k * p.dens, k0 * max(1., p.dens) * 2.2, (lato - 8) / p.dim[0], (alto * .97 - 8) / p.dim[1])
        r = sorted(((max(3, math.ceil(p.dim[1] * p._pm)) + 6, max(3, math.ceil(p.dim[0] * p._pm)) + 6, i) for i, p in enumerate(pp)), key=lambda q: (-(q[1] > lato * .6), -q[0], -q[1])); sky = np.zeros(lato, int); out = {}
        for h, w, i in r:
            if w > lato: return None
            S = np.lib.stride_tricks.sliding_window_view(sky, w)[::3].max(1); x = int(S.argmin()) * 3; y = int(S[x // 3])
            if y + h > alto: return None
            sky[x:x + w] = y + h; out[i] = (x + 3, y + 3, w - 6, h - 6)
        return out
    k = k0 = 9000.
    while max(p.dim[0] * p.dens for p in pp) * k0 > lato - 8: k0 *= .985
    while posa(k) is None: k *= .985
    for i, q in posa(k).items(): pp[i].rett, pp[i].ppm = q, pp[i]._pm
    for p in pz:
        if p.gemello is not None: p.rett, p.ppm = p.gemello.rett, p.gemello.ppm
    trama.SEME[0] = 100; rg.rasterizza(pz, lato); B = bvh_pezzi(*pz); rs = np.random.RandomState(1); raggi = norm(rs.normal(size=(22, 3))); C = np.full((alto, lato, 3), .05); N_ = np.zeros((alto, lato, 3)); N_[..., 2] = 1; O = np.ones((alto, lato, 3)); E = np.zeros((alto, lato, 3))
    for p in pp:
        x, y, w, h = p.rett; M = p.margine; H, W = p.Pmap.shape[:2]; r = trama.R(p, p.Pmap, p.maschera, W, H, p.ppm); r.nor = p.Nmap; r.U -= M / p.ppm; r.V -= M / p.ppm; r.W, r.H = w / p.ppm, h / p.ppm; d = colori[p.mat](r)
        # occlusione: ventidue raggi da un punto ogni cinque
        gy, gx = np.mgrid[0:H:5, 0:W:5]; a = np.ones(gy.shape)
        for j in range(gy.shape[0]):
            for i in range(gy.shape[1]):
                n = p.Nmap[gy[j, i], gx[j, i]]; q = p.Pmap[gy[j, i], gx[j, i]]
                if n @ n < .5: continue
                o = Vector(q + n * .0008); s = raggi + n * 1.05; s /= np.linalg.norm(s, axis=1, keepdims=True); a[j, i] = np.mean([1. if B.ray_cast(o, Vector(v), .09)[0] is None else 0. for v in s])
        a = np.clip(trama.ridim(disegni.sfoca(a, .8), H, W), 0, 1); a = .55 + .45 * a if p.mat in ('tela', 'pezza', 'benda_c') else a; d['c'] = d['c'] * (.42 + .58 * a)[..., None]; g1, g0 = np.gradient(d['h']); n = norm(np.stack([-g0 * p.ppm, g1 * p.ppm, np.ones_like(g0)], -1))
        M3 = 3; sy, sx = np.s_[max(0, y - M3):min(alto, y + h + M3)], np.s_[max(0, x - M3):min(lato, x + w + M3)]; q = lambda k: k[M - (y - sy.start):, M - (x - sx.start):][:sy.stop - sy.start, :sx.stop - sx.start]; m_ = np.clip(d['m'], 0, 1); r_ = np.maximum(np.clip(d['r'], .05, 1), .26); C[sy, sx] = q(np.clip(d['c'], .012, .90)); N_[sy, sx] = q(n); O[sy, sx] = q(np.stack([.35 + .65 * a, r_, m_], -1))
        if 'e' in d: E[sy, sx] = q(np.clip(d['e'], 0, 1))
    im = rg.imm(nome + '_bc', C, lav, True), rg.imm(nome + '_n', N_ * .5 + .5, lav, False), rg.imm(nome + '_orm', O, lav, False); m = rg.materiale(nome, *im, False)
    if E.max() > .05: e = rg.imm(nome + '_e', E, lav, True); n = m.node_tree; t = n.nodes.new('ShaderNodeTexImage'); t.image = e; b = n.nodes['Principled BSDF']; n.links.new(t.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1.
    for i, q in enumerate(altri.values()): muovi(q, lambda v: v - V(3 * (i + 1), 0, 0))
    for no, q in ({nome: base} if not altri else {nome.split('_')[0]: base, **altri}).items():
        ob = rg.mesh(no, q, lato, None, [m, m]); ob.modifiers.clear(); ob.vertex_groups.clear()
        while len(ob.data.uv_layers) > 1: ob.data.uv_layers.remove(ob.data.uv_layers[1])
        l = ob.data.uv_layers[0].data; w = np.zeros(len(l) * 2, np.float32); l.foreach_get('uv', w); w[1::2] = 1 - (1 - w[1::2]) * 2; l.foreach_set('uv', w)
        if q is base:
            for n, p in nodi.items(): e = bpy.data.objects.new(n, None); e.location = p; bpy.context.scene.collection.objects.link(e); e.parent = ob
    bpy.ops.export_scene.gltf(filepath=os.path.join(lav, nome + '.glb'), export_format='GLB', export_yup=True, export_apply=False, export_animations=False, export_image_format='AUTO'); print(nome, 'triangoli', sum(len(x) - 2 for p in pz for x in p.f), 'pixel per metro', round(max(p._pm for p in pp if p.dim[0] == max(q.dim[0] for q in pp))), 'gli altri', round(k))
