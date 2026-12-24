// Prova dell'interfaccia da sola: finto trasporto, dati finti ma credibili. Parametri:
//  ?finestra=borsa|personaggio|abilita|fabbro|negozio|mappa|gruppo|impostazioni|magazzino|morte   ?tocco=1   ?momento=pietra|livello|dado|invito|capo|quieto   ?colori=rossoverde|blugiallo
//  ?clicca=.classe@2 = clicca il terzo; ?sopra=... = ci passa sopra col mouse   ?esito=no = il Fabbro fallisce
//  ?scheda=icone | ?scheda=oggetti&livello=5&piu=9   ?viva=1 = il combattimento finto va avanti (per giocarci a mano)
import type { Comando, Evento, Oggetto, StatoGiocatore } from '@vaelora/protocol';
import { DATI, PER_PAGINA, primaLibera, voceCatalogo } from '@vaelora/shared';
import type { AzioneGioco, VistaMondo } from '../src/contratti.ts';
import { creaInterfaccia } from '../src/interfaccia/index.ts';
import { abilitaConosciute, iconaAbilita } from '../src/interfaccia/icone-abilita.ts';
import { formeOggetti, iconaOggetto, simbolo } from '../src/interfaccia/icone-oggetti.ts';
import quadro from '../../../riferimenti/daniele/villaggio-concept.png?url';

const q = new URLSearchParams(location.search), W = window as unknown as Record<string, unknown>;
const uno = (n: number) => { let s = n; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }, caso = uno(77);
if (q.get('scheda')) {
  const d = document.body; d.replaceChildren(); d.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;align-content:start;padding:8px;background:#1c1612';
  if (q.get('scheda') === 'icone') for (const id of abilitaConosciute()) { const c = iconaAbilita(id); c.title = id; c.style.width = '150px'; d.append(c); }
  else { const l = +(q.get('livello') ?? 20), p = +(q.get('piu') ?? 0); for (const f of formeOggetti()) d.append(iconaOggetto(f, l, p, 80)); for (const s of ['personaggio', 'gruppo', 'borsa', 'abilita', 'mappa', 'impostazioni', 'chiudi', 'piu', 'menu', 'chat', 'mano', 'fabbro', 'negozio', 'corona', 'teschio', 'freccia', 'uscita']) d.append(simbolo(s, 64)); }
  W.PRONTO = true;
} else void prova().catch((e) => { console.error(e); W.PRONTO = true; });

async function prova() {
  // sfondo: il villaggio di Daniele, solo la parte senza la sua interfaccia
  const foto = new Image(); foto.src = quadro; await foto.decode(); const sf = document.createElement('canvas'); sf.width = innerWidth; sf.height = innerHeight; sf.style.cssText = 'width:100%;height:100%'; { const [x, y, w, h] = [330, 100, 1100, 660], k = Math.max(innerWidth / w, innerHeight / h), c = sf.getContext('2d')!; c.imageSmoothingQuality = 'high'; c.drawImage(foto, x + (w - innerWidth / k) / 2, y + (h - innerHeight / k) / 2, innerWidth / k, innerHeight / k, 0, 0, innerWidth, innerHeight);
    // i nomi già scritti nel quadro si coprono con un pezzo vicino sfumato: non sono nostri e confondono
    const X = x + (w - innerWidth / k) / 2, Y = y + (h - innerHeight / k) / 2; for (const [a, b, l, m, da, db] of [[396, 384, 156, 62, 0, -58], [604, 360, 64, 106, -66, 0], [800, 414, 76, 32, 0, 34], [796, 470, 90, 30, 92, 6], [996, 388, 84, 56, -84, 0], [1118, 386, 152, 60, 0, -60], [1376, 396, 154, 64, 0, -66]]) { const t = document.createElement('canvas'), p = 12; t.width = (l + p * 2) * 2; t.height = (m + p * 2) * 2; const z = t.getContext('2d')!; z.filter = 'blur(3px)'; z.drawImage(foto, a - p + da, b - p + db, l + p * 2, m + p * 2, 0, 0, t.width, t.height); z.filter = 'blur(10px)'; z.globalCompositeOperation = 'destination-in'; z.fillRect(p * 2, p * 2, l * 2, m * 2); c.drawImage(t, (a - p - X) * k, (b - p - Y) * k, (l + p * 2) * k, (m + p * 2) * k); } } document.getElementById('sfondo')!.append(sf);

  let nu = 0; const og = (id: string, p: Partial<Oggetto> = {}): Oggetto => ({ uid: 'u' + ++nu, id, quanti: 1, piu: 0, rarita: 'comune', livello: voceCatalogo(id).livello, ...p });
  const inc = DATI.incisioni as unknown as { tipi?: { nome: string }[] }, nomiInc = (JSON.stringify(inc).match(/"(?:nome|tipo)":"[^"]*%[^"]*"/g) ?? []).map((s) => s.split('"')[3]), incidi = (n: number) => Array.from({ length: n }, (_, i) => ({ tipo: nomiInc[(i * 5 + nu) % (nomiInc.length || 1)] ?? 'attacco %', valore: 2 + ((i * 3 + nu) % 7) }));
  const cl = DATI.classi.classi.find((c) => c.id === (q.get('classe') ?? 'guerriero'))!, liv = +(q.get('liv') ?? 34), serie = DATI.oggetti.serie.map((s) => s.livello).filter((l) => l <= liv).at(-1)!, prima = DATI.oggetti.serie.map((s) => s.livello).filter((l) => l < serie).at(-1) ?? serie;
  const PERS = { guerriero: 'spada', ninja: 'pugnali', shura: 'lama_oscura', sciamana: 'campana' } as Record<string, string>, prova = (id: string) => { try { voceCatalogo(id); return true; } catch { return false; } };
  const arma = [...DATI.oggetti.armi].find((a) => a.classi.includes(cl.id) && a.tipo.includes(PERS[cl.id].slice(0, 4))) ?? DATI.oggetti.armi.find((a) => a.classi.includes(cl.id))!, corazza = DATI.oggetti.armature.find((a) => a.classe === cl.id)!, slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  const borsa: (Oggetto | null)[] = Array(PER_PAGINA * 4).fill(null), metti = (o: Oggetto) => { const i = primaLibera(borsa, voceCatalogo(o.id).ingombro); if (i >= 0) borsa[i] = o; };
  for (const [id, p] of [[`${slug(arma.nome)}_${serie}`, { piu: 8, rarita: 'leggendario', incisioni: incidi(5) }], [`${slug(corazza.nome)}_${serie}`, { piu: 6, rarita: 'raro', incisioni: incidi(4) }], [`elmo_${serie}`, { piu: 3, rarita: 'fine', incisioni: incidi(2) }], [`stivali_${serie}`, { piu: 4 }], [`collana_${serie}`, { rarita: 'raro', incisioni: incidi(3), bloccato: true }], [`orecchini_${prima}`, { rarita: 'fine', incisioni: incidi(2) }], [`bracciali_${serie}`, {}], [`${slug(DATI.oggetti.armi.find((a) => !a.classi.includes(cl.id))!.nome)}_${serie}`, { piu: 2 }], ['fibbia_di_ferro_nero', { quanti: 46 }], ['libro_ruota_tempesta', { quanti: 1, rarita: 'fine' }], ['frammento_eco_della_furia_1', { rarita: 'raro' }], ['polvere_brace', { quanti: 3 }], ['sigillo_fabbro', { quanti: 1 }], ['pergamena_del_rinnovo', { quanti: 4 }], ['pergamena_del_ritorno', { quanti: 7 }], ['pergamena_dell_incisione', { quanti: 5 }], ['cera_del_sigillo', { quanti: 2 }], ['tonico_del_cervo', { quanti: 3 }], ['infuso_di_giada', { quanti: 2 }], ['cuore_di_pietra', { quanti: 6 }], ['scheggia_mistica', { quanti: 38 }], [`elmo_${prima}`, {}], [`cintura_${serie}`, { piu: 1 }]] as [string, Partial<Oggetto>][]) if (prova(id)) metti(og(id, p)); else console.info('manca', id);
  for (const m of preventivoMateriali()) if (!borsa.some((b) => b?.id === m)) metti(og(m, { quanti: 24 }));
  function preventivoMateriali() { return [...JSON.stringify(DATI.potenziamento).matchAll(/"([a-z_]+)"/g)].map((m) => m[1]).filter((k, i, a) => a.indexOf(k) === i && prova(k)).slice(0, 8); }
  const posti = { arma: og(`${slug(arma.nome)}_${serie}`, { piu: 7, rarita: 'raro', incisioni: incidi(4) }), armatura: og(`${slug(corazza.nome)}_${serie}`, { piu: 5, rarita: 'fine', incisioni: incidi(2) }), elmo: og(`elmo_${prima}`, { piu: 4 }), stivali: og(`stivali_${prima}`, { piu: 3 }), bracciali: og(`bracciali_${serie}`, { piu: 6, rarita: 'raro', incisioni: incidi(3) }), collana: og(`collana_${prima}`, { rarita: 'fine', incisioni: incidi(1) }) };
  const via = cl.dottrine[0], tutte = [...via.abilita, cl.arteBase as { id: string }], barra = via.abilita.slice(0, 6).map((a) => a.id as string | null); while (barra.length < 6) barra.push(null);
  const ora = 5000, stato: StatoGiocatore = {
    nome: q.get('nome') ?? 'Aldric', classe: cl.id as StatoGiocatore['classe'], corpo: 'm', regno: 'solenne', via: q.get('via') === '0' ? null : via.id, livello: liv, esp: 1_284_300, espPerSalire: 2_061_000, vita: q.has('ferito') ? 380 : 3120, vitaMax: 3850, mana: q.has('ferito') ? 20 : 645, manaMax: 980, attacco: 612, difesa: 388, critico: 0.142, velocita: 6.2,
    caratteristiche: { vit: 38, int: 6, for: 41, des: 17 }, puntiCaratteristica: 3, puntiAbilita: 2, aurei: 1_248_650, borsa, indossato: posti, pozioni: { vita: 126, mana: 48 }, barra,
    abilita: tutte.map((a, i) => ({ id: a.id, livello: i === 0 ? 20 : Math.max(0, 17 - i * 3), grado: i === 0 ? 'B' : i === 1 ? 'C' : null, prontaA: i === 1 ? ora + 3.4 : i === 3 ? ora + 12 : 0, ricarica: i === 3 ? 20 : 8, mana: 40 + i * 12, libri: 3 })),
    schivate: { cariche: 1, massimo: 2, prossimaA: ora + 2 }, catena: q.get('momento') === 'quieto' ? { uccisioni: 0, bonus: 0, scadeA: 0 } : { uccisioni: 37, bonus: 0.12, scadeA: ora + 6 }, venduti: [{ oggetto: og(`stivali_${prima}`, { piu: 2 }), aurei: 5200 }], magazzino: Array(PER_PAGINA * 3).fill(null).map((_, i) => (i === 0 ? og(`elmo_${serie}`, { piu: 7, rarita: 'raro', incisioni: incidi(3) }) : i === 1 ? og('cuore_di_pietra', { quanti: 40 }) : null)),
  };
  const detti: (Comando | AzioneGioco)[] = []; W.DETTI = detti;
  const azione = (a: AzioneGioco) => { if (a.a !== 'camera') detti.push(a); if (a.a === 'attacca' && a.premuto) colpo(); if (a.a === 'muovi') moto = a; if (a.a === 'camera') giro -= a.dx * 0.005; };
  // il finto server: risponde quel tanto che basta per vedere le finestre reagire
  function invia(c: Comando) {
    detti.push(c); const s = ui.stato!, d = (p: Partial<StatoGiocatore>) => ui.evento({ t: 'stato', stato: p });
    if (c.t === 'potenzia') { const b = structuredClone(s.borsa), o = b[c.casella]!, si = q.get('esito') !== 'no'; o.piu += si ? 1 : -1; d({ borsa: b, aurei: s.aurei - 24_000 }); ui.evento({ t: 'esito', op: c.op, ok: true, dati: { riuscito: si, piu: o.piu } }); }
    else if (c.t === 'sposta') { const b = structuredClone(s.borsa); [b[c.a], b[c.da]] = [b[c.da], b[c.a]]; d({ borsa: b }); }
    else if (c.t === 'blocca') { const b = structuredClone(s.borsa); b[c.casella]!.bloccato = c.si; d({ borsa: b }); }
    else if (c.t === 'butta') { const b = structuredClone(s.borsa); b[c.casella] = null; d({ borsa: b }); }
    else if (c.t === 'barra') { const b = [...s.barra], v = b.indexOf(c.id); if (c.id && v >= 0) b[v] = b[c.casella]; b[c.casella] = c.id; d({ barra: b }); }
    else if (c.t === 'caratteristica') d({ caratteristiche: { ...s.caratteristiche, [c.quale]: s.caratteristiche[c.quale] + 1 }, puntiCaratteristica: s.puntiCaratteristica - 1 });
    else if (c.t === 'chat') ui.evento({ t: 'chat', canale: c.canale, da: s.nome, testo: c.testo, ora: adesso });
    else if (c.t === 'rialzati') { ui.evento({ t: 'rialzato', chi: 1, x: 0, z: 0 }); d({ vita: s.vitaMax / 2 }); }
    else if (c.t === 'gruppo' && (c.azione === 'accetta' || c.azione === 'rifiuta')) ui.evento({ t: 'gruppo', gruppo: ui.gruppo });
    else if ('op' in c) ui.evento({ t: 'esito', op: c.op, ok: false, motivo: 'lontano' });
  }
  const ui = creaInterfaccia(document.getElementById('interfaccia')!, { invia, azione, tocco: q.get('tocco') === '1' }); W.UI = ui;
  let adesso = ora, giro = 0, moto = { x: 0, y: 0 }; const io = { x: 0, z: 0, dir: 0.6, dirCamera: 0 };
  ui.evento({ t: 'benvenuto', io: 1, ora, mappa: 'valle_lumeria', seme: 1, stato });
  const ente = (id: number, tipo: 'mostro' | 'giocatore' | 'png' | 'pietra' | 'bottino', modello: string, nome: string, livello: number, x: number, z: number, vita = 1, piu = {}) => ui.evento({ t: 'appare', e: { id, tipo, modello, nome, livello, x, z, dir: 0, vita: 1000 * vita, vitaMax: 1000, ostile: tipo === 'mostro', ...piu } });
  ente(1, 'giocatore', cl.id, stato.nome, liv, 0, 0, 1, { regno: 'solenne' }); ente(2, 'giocatore', 'sciamana', q.get('maligno') === '1' ? '<b>Mir</b>' : 'Mirelle', 33, -5, 2, 0.8, { regno: 'solenne' }); ente(3, 'giocatore', 'ninja', 'Kestrel', 35, 5.5, 3, 0.55, { regno: 'solenne' });
  ente(10, 'mostro', 'lupo_nero', 'Lupo Nero', 32, 3, 7, 0.6); ente(11, 'mostro', 'lupo_nero', 'Lupo Nero', 32, 5, 8.5, 0.35); ente(12, 'mostro', 'orso_bruno', 'Orso Bruno', 34, -4, 9, 1); ente(13, 'mostro', 'orso_bruno', 'Orso Bruno', 36, -7, 12, 0.8, { rarita: 'raro' });
  ente(20, 'png', 'fabbro', 'png.fabbro', 60, -9, 6); ente(21, 'png', 'mercante_generale', 'png.mercante_generale', 60, 10, 11); ente(30, 'bottino', `${slug(arma.nome)}_${serie}`, `${arma.nome}`, serie, 1.5, 3.2, 1, { rarita: 'raro' });
  const membro = (id: number, nome: string, classe: 'guerriero' | 'ninja' | 'shura' | 'sciamana', livello: number, vita: number, mana: number, vicino = true) => ({ id, nome, classe, livello, vita, mana, x: 3, z: 4, vicino });
  if (q.get('gruppo') !== '0') ui.evento({ t: 'gruppo', gruppo: { capo: 2, modo: 'equa', bonusEsp: 0.24, affiatamento: 0.05, membri: [membro(1, stato.nome, cl.id as 'guerriero', liv, 0.81, 0.65), membro(2, 'Mirelle', 'sciamana', 33, 0.8, 0.9), membro(3, 'Kestrel', 'ninja', 35, 0.55, 0.3), membro(4, 'Vorhan', 'shura', 31, 0.2, 0.7, false)] } });
  for (const [canale, da, testo] of [['commercio', 'Orla', 'Cerco elmo fine dal 30 in su, pago bene'], ['regno', 'Taren', 'Pietra Mistica vicino al ponte vecchio, venite'], ['gruppo', 'Mirelle', 'Vi curo io, voi pensate agli orsi'], ['vicini', 'Kestrel', q.get('maligno') === '1' ? '<img src=x onerror=alert(1)><b>grassetto</b>' : 'Bella spada! Dove l\'hai presa?']] as const) ui.evento({ t: 'chat', canale, da, testo, ora });
  ui.evento({ t: 'effetto', su: 1, id: 'lama_ardente', durata: 30, attivo: true }); ui.evento({ t: 'effetto', su: 1, id: 'tonico_del_cervo', durata: 600, attivo: true }); ui.evento({ t: 'effetto', su: 10, id: 'veleno', durata: 8, attivo: true }); ui.evento({ t: 'effetto', su: 10, id: 'stordimento', durata: 2, attivo: true });
  const P = [0, 0]; const vista: VistaMondo = {
    sulloSchermo(id, alza) { const n = posti3d.get(id); if (!n) return null; const c = Math.cos(giro), s = Math.sin(giro), dx = n[0] - io.x, dz = n[1] - io.z, x = dx * c - dz * s, z = dx * s + dz * c + 9; if (z < 1) return null; const k = innerHeight * 0.95 / z; P[0] = innerWidth / 2 + x * k; P[1] = innerHeight * 0.42 + (2.9 - alza) * k; return { x: P[0], y: P[1], distanza: z }; },
    io, bersaglio: q.get('momento') === 'quieto' ? null : q.get('momento') === 'capo' ? 13 : 10, luogo: q.get('luogo') ?? 'Villaggio di Aurelia', canale: 'Canale 1',
  };
  const posti3d = new Map<number, [number, number]>([[1, [0, 0]], [2, [-5, 2]], [3, [5.5, 3]], [10, [3, 7]], [11, [5, 8.5]], [12, [-4, 9]], [13, [-7, 12]], [20, [-9, 6]], [21, [10, 11]], [30, [1.5, 3.2]]]);
  function colpo() { const a = [10, 11, 12][Math.floor(caso() * 3)], critico = caso() > 0.7; ui.evento({ t: 'colpo', da: 1, a, danno: Math.round(180 + caso() * 260) * (critico ? 2 : 1), critico, tipo: caso() > 0.75 ? 'abilita' : 'normale', vita: 300 + caso() * 600 }); }
  const colpi = () => { colpo(); colpo(); ui.evento({ t: 'colpo', da: 1, a: 10, danno: 1284, critico: true, tipo: 'abilita', vita: 520 }); ui.evento({ t: 'colpo', da: 1, a: 11, danno: 96, critico: false, tipo: 'dot', vita: 330 }); ui.evento({ t: 'colpo', da: 2, a: 1, danno: 410, critico: false, tipo: 'cura', vita: ui.stato!.vita }); ui.evento({ t: 'colpo', da: 12, a: 1, danno: 73, critico: false, tipo: 'normale', vita: ui.stato!.vita }); ui.evento({ t: 'colpo', da: 1, a: 12, danno: 0, critico: false, tipo: 'mancato', vita: 1000 }); };
  const passo = (dt: number) => { adesso += dt; io.x += moto.x * dt * 6; io.z -= -moto.y * dt * 6; ui.aggiorna(dt, vista); };
  for (let i = 0; i < 12; i++) passo(0.05);
  const m = q.get('momento');
  if (m === 'pietra') ui.evento({ t: 'pietra', fase: 'annuncio', id: 40, x: 60, z: -72, livello: 35, tra: 28 }); if (m === 'livello') ui.evento({ t: 'livello', chi: 1, livello: liv + 1 });
  if (m === 'dado') ui.evento({ t: 'dado', id: 50, oggetto: og(`${slug(corazza.nome)}_${serie}`, { piu: 3, rarita: 'leggendario', incisioni: incidi(4) }), finoA: ora + 18, serve: true }); if (m === 'invito') ui.evento({ t: 'gruppo', gruppo: null, invito: { da: 2, nome: 'Mirelle' } });
  if (m === 'avviso') ui.evento({ t: 'esito', op: 'x', ok: false, motivo: 'borsa_piena' }); if (m !== 'quieto') { ui.evento({ t: 'esperienza', quanta: 12_480, base: 9000, bonusGruppo: 0.24, affiatamento: 0.05, catena: 0.12 }); ui.evento({ t: 'stato', stato: { aurei: stato.aurei + 1370 } }); }
  const f = q.get('finestra'); if (f === 'morte') { ui.evento({ t: 'stato', stato: { vita: 0 } }); ui.evento({ t: 'caduto', chi: 1, da: 12 }); } else if (f) for (const k of f.split(',')) ui.apri?.(k, k === 'negozio' ? 'mercante_generale' : undefined);
  const tocca = async (k: string, f: (n: HTMLElement) => void) => { for (const s of (q.get(k) ?? '').split(',').filter(Boolean)) { const [c, n] = s.split('@'), e = document.querySelectorAll<HTMLElement>(c)[+(n ?? 0)]; if (e) f(e); else console.warn('non trovato', s); await new Promise((r) => setTimeout(r, +(q.get('aspetta') ?? 60))); } };
  await tocca('clicca', (n) => n.click());
  await document.fonts.ready; await new Promise((r) => setTimeout(r, +(q.get('attesa') ?? 1500))); for (let i = 0; i < 8; i++) passo(0.05);
  if (m !== 'quieto') colpi(); for (let i = 0; i < 6; i++) passo(0.04);
  // misura: quanto costa un fogramma (medio e peggiore) e quanti elementi ci sono
  W.MISURE = () => { const T: number[] = []; for (let i = 0; i < 300; i++) { if (i % 20 === 0) colpo(); const t = performance.now(); passo(1 / 60); T.push(performance.now() - t); } T.sort((a, b) => a - b); const manca = [...document.querySelectorAll('.vi *')].flatMap((n) => [n.childElementCount ? '' : n.textContent ?? '', (n as HTMLElement).title ?? '']).filter((s) => /^[a-z]+\.[a-z_.]+$/.test(s)); return { mediaMs: +(T.reduce((a, b) => a + b) / 300).toFixed(3), p99: +T[296].toFixed(2), iniettati: document.querySelectorAll('.vi img[src=x],.vi b b,.vi .r img').length, elementi: document.querySelectorAll('.vi *').length, testiMancanti: [...new Set(manca)], tagliati: tagliati() }; };
  /** testi più larghi della loro scatola, o fuori dallo schermo */
  function tagliati() { const v: string[] = []; for (const n of document.querySelectorAll<HTMLElement>('.vi *')) { if (n.childElementCount || !n.textContent?.trim() || !n.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue; const r = n.getBoundingClientRect(); if (!r.width) continue; if (n.scrollWidth > n.clientWidth + 1 && n.clientWidth) v.push('largo:' + n.className + ':' + n.textContent.slice(0, 30)); else if ((r.right > innerWidth + 1 || r.left < -1) && !n.closest('.annuncio')) v.push('fuori:' + n.className + ':' + n.textContent.slice(0, 30)); } return v.slice(0, 12); }
  if (q.get('viva') === '1') { let p = performance.now(), tic = 0; const via = (t: number) => { const dt = Math.min(0.05, (t - p) / 1000); p = t; passo(dt); if ((tic += dt) > 0.6) { tic = 0; colpo(); } requestAnimationFrame(via); }; requestAnimationFrame(via); }
  await new Promise((r) => setTimeout(r, 500)); await tocca('sopra', (n) => n.dispatchEvent(new PointerEvent('pointerenter'))); await new Promise((r) => setTimeout(r, 200)); W.PRONTO = true;
}
