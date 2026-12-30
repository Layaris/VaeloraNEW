// Accesso, dispositivi, nomi, magazzino del conto, registro, diario, chat: gli oggetti veri su SQLite in memoria, senza Cloudflare. Quasi tutto è visto da chi prova a imbrogliare.
import { expect, test, vi } from 'vitest';
import type { Comando, Oggetto } from '@vaelora/protocol';
import { CASELLE_MAGAZZINO, DATI } from '@vaelora/shared';
import { CHIUSURA } from '@vaelora/sim/src/codifica/index.ts';
import { accese, respira, GIORNO, tra, V1, regno, linea, eroe, dentro, dai, FRENI, maschera, Presenze, rete } from './banco-prova.ts';

test('ospite: entra e gioca; un gettone falso, rovinato o a caso non apre niente', async () => {
  const r = regno(), z = r.zona(), g = await r.ospite(); expect(g).toMatch(/^[\w-]{54}$/); const a = await dentro(z, 'Aria', g); expect(a.chiuso).toBeNull(); expect(z.rapporto().giocatori).toBe(1);
  const quasi = g.slice(0, -1) + (g.endsWith('A') ? 'B' : 'A'), altro = await r.ospite();
  for (const falso of [quasi, g.slice(0, 22) + altro.slice(22), altro.slice(0, 22) + g.slice(22), 'a'.repeat(54), 'f'.repeat(64), 'x'.repeat(32)]) { const l = await dentro(z, 'Aria', falso); expect(l.chiuso, falso).toEqual({ codice: CHIUSURA.rifiutato, motivo: 'gettone' }); expect((await r.chiama('conto', {}, falso)).stato).toBe(401); }
  expect(a.chiuso).toBeNull(); expect(z.rapporto().giocatori).toBe(1);
});

test('codice via e-mail: 6 cifre, 10 minuti, 5 tentativi, una volta sola, uno al minuto', async () => {
  const r = regno(), email = ' Aria@Posta.IT ', entra = (codice: string, ip?: string) => r.chiama('entra', { email, codice, dispositivo: r.d() }, undefined, ip), chiedi = async () => (await r.chiama('codice', { email })) as Record<string, any>;
  const p = await chiedi(); expect(p.prova).toMatch(/^\d{6}$/); expect(await chiedi()).toMatchObject({ stato: 429, motivo: 'aspetta' });
  const sbagliato = p.prova === '000000' ? '000001' : '000000'; for (const rimasti of [4, 3, 2, 1]) expect(await entra(sbagliato)).toMatchObject({ motivo: 'codice_sbagliato', rimasti }); expect((await entra(sbagliato)).motivo).toBe('troppi_tentativi'); expect((await entra(p.prova)).motivo).toBe('troppi_tentativi');
  tra(61_000); const q = await chiedi(), due = await Promise.all([entra(q.prova), entra(q.prova)]); expect(due.filter((x) => x.gettone)).toHaveLength(1); expect(due.find((x) => !x.gettone)!.motivo).toBe('codice_scaduto');   // lo stesso codice due volte insieme: entra uno
  tra(61_000); const s = await chiedi(); tra(10 * 60_000); expect((await entra(s.prova)).motivo).toBe('codice_scaduto');
  tra(3_600_000); const u = await entra((await chiedi()).prova); expect(u.nuovo).toBe(false); expect(u.gettone.slice(0, 22)).toBe(due.find((x) => x.gettone)!.gettone.slice(0, 22));      // stesso indirizzo, stesso conto
  const c = await r.chiama('conto', {}, u.gettone); expect(c).toMatchObject({ ospite: false, email: 'a•••@p•••.it' }); expect(JSON.stringify([...(r.env.POSTA as { m: Map<string, unknown> }).m.keys()])).not.toContain('aria');
});

test('un dispositivo nuovo lascia un avviso; scollegarlo lo butta fuori anche mentre gioca', async () => {
  const r = regno(), z = r.zona(), email = 'b@posta.it', entra = async (n: string) => { tra(61_000); const c = await r.chiama('codice', { email }); return (await r.chiama('entra', { email, codice: c.prova, dispositivo: r.d(n) })) as Record<string, any>; };
  const uno = await entra('telefono'); expect(uno.dispositivoNuovo).toBe(false); const due = await entra('computer'); expect(due.dispositivoNuovo).toBe(true); expect((await entra('telefono')).dispositivoNuovo).toBe(false);
  expect((await r.chiama('conto', {}, uno.gettone)).stato).toBe(401);                                    // il telefono è rientrato: il suo gettone di prima non vale più
  const g = (await entra('telefono')).gettone, v = await r.chiama('conto', {}, g); expect(v.avvisi).toMatchObject([{ tipo: 'dispositivo', testo: 'computer' }]); expect(v.dispositivi).toHaveLength(2);
  const l = await dentro(z, 'Boro', due.gettone); expect(l.chiuso).toBeNull(); expect((await r.chiama('scollega', { id: v.dispositivi.find((x: any) => !x.questo).id }, g)).ok).toBe(true); expect(l.chiuso).toEqual({ codice: CHIUSURA.rifiutato, motivo: 'gettone' });
  expect((await dentro(z, 'Boro', due.gettone)).chiuso?.motivo).toBe('gettone'); expect((await dentro(z, 'Boro', g)).chiuso).toBeNull(); expect(z.rapporto().giocatori).toBe(1);
});

test('il gettone scade dopo 30 giorni senza usarlo; chi gioca non se ne accorge', async () => {
  const r = regno(), a = await r.ospite(); tra(20 * GIORNO); expect((await r.chiama('conto', {}, a)).stato).toBe(200); tra(20 * GIORNO); expect((await r.chiama('conto', {}, a)).stato).toBe(200); tra(31 * GIORNO); expect((await r.chiama('conto', {}, a)).stato).toBe(401);
});

test('ospite: dopo 30 giorni non gioca finché non lo collega a un’e-mail, e il personaggio è ancora lì', async () => {
  const r = regno(), z = r.zona(), g = await r.ospite(), a = await dentro(z, 'Aria', g); eroe('Aria').g!.stato.aurei = 321; a.cade(CHIUSURA.esco); await respira(200);
  tra(29 * GIORNO); expect((await r.chiama('conto', {}, g)).ospite).toBe(true); tra(2 * GIORNO); expect((await dentro(z, 'Aria', g)).chiuso?.motivo).toBe('prova_finita');
  const c = await r.chiama('codice', { email: 'a@a.it' }), s = await r.chiama('entra', { email: 'a@a.it', codice: c.prova, dispositivo: r.d() }, g); expect(s.gettone.slice(0, 22)).toBe(g.slice(0, 22));
  expect((await dentro(z, 'Aria', s.gettone)).chiuso).toBeNull(); expect(eroe('Aria').g!.stato.aurei).toBe(321);
  // un indirizzo che ha già un conto non si può dare a un ospite, e l'ospite resta com'era
  const g2 = await r.ospite(); tra(61_000); const c2 = await r.chiama('codice', { email: 'a@a.it' }); expect((await r.chiama('entra', { email: 'a@a.it', codice: c2.prova, dispositivo: r.d() }, g2)).motivo).toBe('email_gia_usata'); expect((await r.chiama('conto', {}, g2)).ospite).toBe(true);
});

test('codice di recupero: vale una volta, scollega tutti gli altri, quello vecchio non vale più', async () => {
  const r = regno(), z = r.zona(), g = await r.ospite(), a = await dentro(z, 'Aria', g), primo = (await r.chiama('nuovo-recupero', {}, g)).recupero as string; expect(primo).toMatch(/^([A-Z2-9]{5}-){3}[A-Z2-9]{5}$/);
  const buono = (await r.chiama('nuovo-recupero', {}, g)).recupero as string, usa = (codice: string) => r.chiama('recupero', { codice, dispositivo: r.d('nuovo') });
  expect((await usa(primo)).motivo).toBe('recupero_sbagliato'); expect((await usa('AAAAA-AAAAA-AAAAA-AAAAA')).motivo).toBe('recupero_sbagliato');
  const l = await Promise.all([usa(buono.toLowerCase().replaceAll('-', ' ')), usa(buono)]), s = l.find((x) => x.gettone)!; expect(l.filter((x) => x.gettone)).toHaveLength(1); expect(s.recupero).not.toBe(buono);
  expect(a.chiuso?.motivo).toBe('gettone'); expect((await r.chiama('conto', {}, g)).stato).toBe(401); expect((await dentro(z, 'Aria', s.gettone)).chiuso).toBeNull(); expect((await usa(s.recupero)).gettone).toBeTruthy();
});

test('limite per indirizzo: dopo troppe prove si aspetta, gli altri entrano lo stesso', async () => {
  const r = regno(), [massimo] = FRENI.ospite, prova = (ip: string) => r.chiama('ospite', { dispositivo: r.d() }, undefined, ip);
  for (let i = 0; i < massimo; i++) expect((await prova('10.9.9.9')).stato).toBe(200); const no = await prova('10.9.9.9'); expect(no).toMatchObject({ stato: 429, motivo: 'troppe_prove' }); expect(no.tra).toBeGreaterThan(3000);
  expect((await prova('10.9.9.8')).stato).toBe(200); tra(3_600_001); expect((await prova('10.9.9.9')).stato).toBe(200);
  expect(rete('2001:db8:1:2:3:4:5:6')).toBe(rete('2001:db8:1:2::9')); expect(rete('2001:db8::1')).not.toBe(rete('2001:db8:0:1::1')); expect(maschera('mario@esempio.co.uk')).toBe('m•••@e•••.uk');
});

test('richieste rovinate o da un’altra pagina: rifiutate senza rompere niente', async () => {
  const r = regno(); for (const c of ['', '{', '[]', 'null', '{"dispositivo":3}', JSON.stringify({ dispositivo: { id: 'x', nome: 'y' } }), 'a'.repeat(5000)]) expect((await r.chiama('ospite', c)).stato, c.slice(0, 20)).toBeGreaterThanOrEqual(400);
  for (const email of ['', 'x', 'a@b', 'a b@c.it', '<a>@b.it', 7, 'a'.repeat(300) + '@b.it']) expect((await r.chiama('codice', { email })).motivo).toBe('email_non_valida');
  expect((await r.chiama('ospite', { dispositivo: r.d() }, undefined, '1.1.1.1', { Origin: 'https://cattivo.example' })).motivo).toBe('origine'); expect((await r.chiama('niente')).stato).toBe(404);
  delete r.env.PROVA; expect((await r.chiama('codice', { email: 'a@b.it' })).motivo).toBe('email_spente');   // fuori dalla prova locale, senza il segreto, l'e-mail resta chiusa
});

test('nomi unici: due che lo chiedono insieme, uno solo lo ha; maiuscole e forme Unicode non ingannano', async () => {
  const r = regno(), z = r.zona(), z2 = r.zona('valle_lumeria/2'), l = [linea(z), linea(z2)]; const g = [await r.ospite(), await r.ospite()]; await Promise.all(l.map((x, i) => x.entra('Aria', g[i]!))); await respira(200);
  expect(l.filter((x) => x.chiuso?.motivo === 'nome_preso')).toHaveLength(1); expect(z.rapporto().giocatori + z2.rapporto().giocatori).toBe(1); const terzo = await r.ospite();
  for (const n of ['ARIA', 'aria', 'Ａria']) expect((await dentro(z, n, terzo)).chiuso?.motivo, n).toBe('nome_preso'); expect((await dentro(z, 'Ariel', terzo)).chiuso).toBeNull();
});

test('il nome si prenota alla creazione: chi arriva secondo lo sa subito e non nasce nessun conto', async () => {
  const r = regno(), z = r.zona(), nasce = (nome: unknown, classe: unknown = 'ninja', ip = '10.2.0.' + Math.floor(Math.random() * 250)) => r.chiama('ospite', { dispositivo: r.d(), nome, classe }, undefined, ip), conti = () => (r.env.CONTO as { m: Map<string, unknown> }).m.size;
  const a = await nasce('Aria'); expect(a.gettone).toMatch(/^[\w-]{54}$/); const prima = conti(); expect(await nasce('ARIA')).toMatchObject({ stato: 409, motivo: 'nome_preso' }); expect(await nasce('aria', 'guerriero')).toMatchObject({ motivo: 'nome_preso' });
  for (const [n, m] of [['x', 'nome'], ['1ab', 'nome'], [' Aria', 'nome'], [7, 'nome'], ['a'.repeat(17), 'nome'], ['Moderatore', 'nome_riservato']] as const) expect((await nasce(n)).motivo, String(n)).toBe(m); expect((await nasce('Bice', 'drago')).motivo).toBe('richiesta'); expect(conti()).toBe(prima);
  const l = await dentro(z, 'Aria', a.gettone); expect(l.chiuso).toBeNull();                                        // la prenotazione è la stessa scritta che cerca il conto: chi l'ha fatta entra
  expect((await dentro(z, 'Aria', await r.ospite())).chiuso?.motivo).toBe('nome_preso');
  expect(await r.chiama('nome', { nome: 'Boro', classe: 'ninja' }, a.gettone)).toMatchObject({ stato: 200, ok: true }); expect((await nasce('Boro')).motivo).toBe('nome_preso'); expect((await r.chiama('nome', { nome: 'Cora', classe: 'ninja' })).stato).toBe(401);
});

test('magazzino del conto: quello che mette uno lo prende l’altro, e il registro torna sempre', async () => {
  const r = regno(), z = r.zona(), g = await r.ospite(), a = await dentro(z, 'Aria', g), st = eroe('Aria').g!.stato; st.aurei += 1000;
  const spada = dai('Aria', 'cosa-1'), o = st.borsa[spada]!; st.magazzino = new Array<Oggetto | null>(CASELLE_MAGAZZINO).fill(null); st.magazzino[0] = o; st.borsa[spada] = null; a.cade(CHIUSURA.esco); await respira(300);
  await dentro(z, 'Bice', g); const b = eroe('Bice').g!.stato; expect(b.magazzino![0]).toEqual(o); expect(b.borsa.some((x) => x?.uid === o.uid)).toBe(false); const c = r.conto(g); expect(await c.controlla()).toEqual([]);
  const v = b.borsa.findIndex((x) => !x); b.borsa[v] = b.magazzino![0]!; b.magazzino![0] = null; b.aurei += 5; await respira(61_000); expect(await c.controlla()).toEqual([]); const m = await c.movimenti(); expect(m.some((x) => x.dove === 'magazzino' && x.cose.includes(o.uid))).toBe(true); expect(m.at(-1)!.perche).toContain('nascita');
  // chi tocca una scheda a mano si vede: il controllo non torna più
  const sql = (c as unknown as { sql(t: string): { scheda: string }[] }), [riga] = sql.sql("SELECT scheda FROM personaggio WHERE chiave = 'ninja/bice'"), falsa = JSON.parse(riga!.scheda); falsa.salvato.stato.aurei += 1; (c as unknown as { sql(t: string, ...v: string[]): unknown }).sql("UPDATE personaggio SET scheda = ? WHERE chiave = 'ninja/bice'", JSON.stringify(falsa)); expect(await c.controlla()).toHaveLength(1);
});

test('una scheda vecchia che arriva tardi non copre quella nuova', async () => {
  const attese: (() => void)[] = []; let ferma = false; const r = regno({ guasta: () => (ferma ? new Promise<void>((f) => { attese.push(f); }) : undefined) }), z = r.zona(), g = await r.ospite(); await dentro(z, 'Aria', g); await respira(1500);
  const st = eroe('Aria').g!.stato; ferma = true; st.aurei = 111; await respira(61_000); ferma = false; st.aurei = 222; await respira(61_000); for (const f of attese) f(); await respira(100);
  expect((await r.conto(g).movimenti())[0]!.aurei).not.toBe(-111); await r.conto(g).controlla().then((x) => expect(x).toEqual([])); const v = JSON.parse((r.conto(g) as unknown as { sql(t: string): { scheda: string }[] }).sql('SELECT scheda FROM personaggio')[0]!.scheda); expect(v.salvato.stato.aurei).toBe(222);
});

test('scambio e guasto a metà: dopo la caduta l’oggetto è di uno solo, mai di due e mai di nessuno', async () => {
  let rotto = ''; const muto = vi.spyOn(console, 'error').mockImplementation(() => {}), r = regno({ guasta: (k) => { if (rotto && k.includes(rotto)) throw new Error('rete'); } }), z = r.zona(), ga = await r.ospite(), gb = await r.ospite(); await dentro(z, 'Aria', ga); await dentro(z, 'Boro', gb); await respira(2500);
  const s = accese.at(-1)!, a = eroe('Aria'), b = eroe('Boro'), i = dai('Aria', 'cosa-2'), o = a.g!.stato.borsa[i]!, prima = (b.g!.stato.aurei = 100); await respira(61_000); a.g!.stato.borsa[i] = null; b.g!.stato.borsa[b.g!.stato.borsa.findIndex((x) => !x)] = o; a.g!.stato.aurei += 40; b.g!.stato.aurei -= 40;
  rotto = 'aria'; s.mondo.annuncia('scambio', { da: a, a: b, aureiDa: 0, aureiA: 40, daDa: [], daA: [] }); await respira(100);
  expect(r.diari.get(V1)!.length).toBeGreaterThan(0);                                                     // Boro è scritto, Aria no: qui la zona cade
  rotto = ''; const z2 = r.zona(); accese.length = 0; const chi = await Promise.all([dentro(z2, 'Aria', ga), dentro(z2, 'Boro', gb)]); expect(chi.map((x) => x.chiuso)).toEqual([null, null]);
  const ha = (n: string) => eroe(n).g!.stato.borsa.some((x) => x?.uid === o.uid); expect([ha('Aria'), ha('Boro')]).toEqual([false, true]); expect(eroe('Boro').g!.stato.aurei).toBe(prima - 40); expect(r.diari.get(V1)).toEqual([]);
  for (const g of [ga, gb]) expect(await r.conto(g).controlla()).toEqual([]); expect((await r.conto(ga).movimenti()).some((m) => m.perche.includes('scambio:Boro'))).toBe(true); muto.mockRestore();
});

/** livello 20, mille Aurei, uno accanto all'altro appena fuori dal Borgo, lontano dalle bestie */
function prontiAlDuello() {
  const s = accese.at(-1)!; ['Aria', 'Boro'].forEach((n, i) => { const e = eroe(n); e.g!.stato.aurei = 1000; while (e.g!.stato.livello < 20) s.mondo.s.giocatore.esperienza(e, e.g!.stato.espPerSalire); e.x = i * 2; e.z = 60; });
}

test('duello con scommessa e guasto a metà: gli Aurei cambiano di mano una volta sola', async () => {
  let rotto = ''; const muto = vi.spyOn(console, 'error').mockImplementation(() => {}), r = regno({ guasta: (k) => { if (rotto && k.includes(rotto)) throw new Error('rete'); } }), z = r.zona(), ga = await r.ospite(), gb = await r.ospite(), a = await dentro(z, 'Aria', ga), b = await dentro(z, 'Boro', gb); await respira(2500);
  prontiAlDuello(); await respira(61_000);
  a.invia({ t: 'duello', azione: 'proponi', chi: eroe('Boro').id, scommessa: 300 }); await respira(200); b.invia({ t: 'duello', azione: 'accetta', chi: eroe('Aria').id }); await respira(5000); expect([eroe('Aria').g!.stato.aurei, eroe('Boro').g!.stato.aurei]).toEqual([700, 700]);
  rotto = 'aria'; b.invia({ t: 'duello', azione: 'resa' }); await respira(200); expect([eroe('Aria').g!.stato.aurei, eroe('Boro').g!.stato.aurei]).toEqual([1300, 700]); expect(r.diari.get(V1)!.length).toBeGreaterThan(0);   // chi ha perso è scritto, chi ha vinto no: qui la zona cade
  rotto = ''; const z2 = r.zona(); accese.length = 0; await Promise.all([dentro(z2, 'Aria', ga), dentro(z2, 'Boro', gb)]); expect([eroe('Aria').g!.stato.aurei, eroe('Boro').g!.stato.aurei]).toEqual([1300, 700]); expect(r.diari.get(V1)).toEqual([]); muto.mockRestore();
});

test('duello interrotto da un guasto: ognuno riprende la sua posta', async () => {
  const r = regno(), z = r.zona(), ga = await r.ospite(), gb = await r.ospite(), a = await dentro(z, 'Aria', ga), b = await dentro(z, 'Boro', gb); await respira(2500);
  prontiAlDuello(); await respira(500);
  a.invia({ t: 'duello', azione: 'proponi', chi: eroe('Boro').id, scommessa: 300 }); await respira(200); b.invia({ t: 'duello', azione: 'accetta', chi: eroe('Aria').id }); await respira(61_000); expect(eroe('Aria').g!.stato.aurei).toBe(700);   // si salva a duello in corso
  const z2 = r.zona(); accese.length = 0; await Promise.all([dentro(z2, 'Aria', ga), dentro(z2, 'Boro', gb)]); expect([eroe('Aria').g!.stato.aurei, eroe('Boro').g!.stato.aurei]).toEqual([1000, 1000]);
});

test('gettare a terra e raccogliere: chi getta è scritto prima di chi prende, anche se il suo conto non risponde', async () => {
  let rotto = false; const muto = vi.spyOn(console, 'error').mockImplementation(() => {}), r = regno({ guasta: (k) => { if (rotto && k.includes('aria')) throw new Error('rete'); } }), z = r.zona(), ga = await r.ospite(), a = await dentro(z, 'Aria', ga); await respira(3000);
  const st = eroe('Aria').g!.stato, i = dai('Aria', 'cosa-3'), uid = st.borsa[i]!.uid; await respira(61_000); rotto = true; a.invia({ t: 'butta', casella: i, quanti: st.borsa[i]!.quanti }); await respira(200);
  expect(st.borsa.some((x) => x?.uid === uid)).toBe(false); expect(r.diari.get(V1)!.at(-1)!.testo).not.toContain(uid); rotto = false; const z2 = r.zona(); await respira(50); accese.length = 0; await dentro(z2, 'Aria', ga); expect(eroe('Aria').g!.stato.borsa.some((x) => x?.uid === uid)).toBe(false); muto.mockRestore();
});

test('chat: ignorare, segnalare con gli ultimi messaggi, silenzio deciso da una persona', async () => {
  const r = regno(), z = r.zona(), ga = await r.ospite(), gb = await r.ospite(), a = await dentro(z, 'Aria', ga), b = await dentro(z, 'Boro', gb), parole = (l: typeof a) => l.eventi.flatMap((e) => (e.t === 'chat' && e.da === 'Boro' ? [e.testo] : []));
  const parla = async (testo: string) => { b.invia({ t: 'chat', canale: 'vicini', testo }); await respira(16_000); }; await parla('brutte cose'); expect(parole(a)).toEqual(['brutte cose']);
  a.invia({ t: 'segnala', op: 's1', nome: 'Boro', perche: 'insulti' }); a.invia({ t: 'segnala', op: 's1', nome: 'Boro', perche: 'insulti' }); a.invia({ t: 'ignora', op: 'i1', nome: 'Boro', si: true }); a.invia({ t: 'ignora', op: 'i2', nome: 'Aria', si: true }); await respira(200);
  expect(r.segnalazioni).toHaveLength(1); expect(r.segnalazioni[0]).toMatchObject({ da: 'Aria', contro: 'Boro', perche: 'insulti', messaggi: [{ da: 'Boro', testo: 'brutte cose' }] }); const esiti = a.eventi.filter((e) => e.t === 'esito'); expect(esiti).toContainEqual({ t: 'esito', op: 'i1', ok: true }); expect(esiti).toContainEqual({ t: 'esito', op: 'i2', ok: false, motivo: 'te_stesso' });
  await parla('ancora'); expect(parole(a)).toEqual(['brutte cose']); expect(parole(b)).toHaveLength(2); a.invia({ t: 'ignora', op: 'i3', nome: 'Boro', si: false }); await respira(200);
  await r.conto(gb).sanziona('ora', 'insulti'); await parla('zitto?'); expect(parole(a)).toHaveLength(1); expect(b.eventi).toContainEqual({ t: 'annuncio', chiave: 'rete.muto', valori: { minuti: 60 } }); expect((await r.chiama('conto', {}, gb)).avvisi[0]).toMatchObject({ tipo: 'sanzione_ora' });
  // anche l'annuncio per cercare compagni è un testo che leggono tutti: con il silenzio non passa, l'elenco sì
  const annunci = () => b.eventi.filter((e) => e.t === 'ricerca_gruppo').at(-1); b.eventi.length = 0; b.invia({ t: 'cerca', azione: 'annuncia', testo: 'insulto', attivita: 'caccia' }); await respira(200); expect(annunci()).toBeUndefined(); expect(b.eventi).toContainEqual(expect.objectContaining({ chiave: 'rete.muto' })); b.invia({ t: 'cerca', azione: 'elenco' }); await respira(200); expect(annunci()).toMatchObject({ annunci: [] });
  await respira(3_600_000); await parla('scusate'); expect(parole(a)).toHaveLength(2); await r.conto(gb).sanziona('sospeso', 'grave'); expect(b.chiuso).not.toBeNull(); expect((await dentro(z, 'Boro', gb)).chiuso?.motivo).toBe('sospeso'); await r.conto(gb).perdona(); expect((await dentro(z, 'Boro', gb)).chiuso).toBeNull();
}, 30_000);

/** due amici nello stesso canale, con l'amicizia già scritta */
async function amiciNelCanale1(r: ReturnType<typeof regno>) {
  const z = r.zona(), ga = await r.ospite(), gb = await r.ospite(), a = await dentro(z, 'Aria', ga), b = await dentro(z, 'Boro', gb);
  a.invia({ t: 'amico', azione: 'chiedi', nome: 'Boro' }); await respira(200); b.invia({ t: 'amico', azione: 'accetta', chi: eroe('Aria').id }); await respira(300); return { z, ga, gb, a, b };
}
const rigaDi = (l: ReturnType<typeof linea>, nome: string) => l.eventi.flatMap((e) => (e.t === 'amici' && e.amici ? [e.amici] : [])).at(-1)?.find((x) => x.nome === nome);
const lette = (l: ReturnType<typeof linea>) => l.eventi.flatMap((e) => (e.t === 'chat' ? [`${e.da}>${e.a}: ${e.testo}`] : [])), rifiuti = (l: ReturnType<typeof linea>) => l.eventi.flatMap((e) => (e.t === 'esito' && !e.ok ? [e.motivo] : []));

test('un\'amicizia nuova si scrive subito e insieme, anche se il server cade a metà; chi è bloccato non può sussurrare né chiedere niente, nemmeno dopo un rientro', async () => {
  let guasto = false; const r = regno({ guasta: (chiave) => { if (guasto && chiave.toLowerCase().includes('boro')) throw new Error('guasto'); } }), z = r.zona(), ga = await r.ospite(), gb = await r.ospite(), a = await dentro(z, 'Aria', ga), b = await dentro(z, 'Boro', gb); await respira(1500);
  guasto = true; a.invia({ t: 'amico', azione: 'chiedi', nome: 'Boro' }); await respira(200); b.invia({ t: 'amico', azione: 'accetta', chi: eroe('Aria').id }); await respira(300);
  const nelDiario = r.diari.get(V1)!.map((s) => s.testo); expect(nelDiario).toHaveLength(1); expect(nelDiario[0]).toContain('"amici":[{"nome":"Aria"}]');   // Aria è già nel suo conto, Boro aspetta nel diario
  guasto = false; r.zone.delete(V1); const z2 = r.zona(); await respira(500); expect(r.diari.get(V1)).toHaveLength(0);
  const a2 = await dentro(z2, 'Aria', ga), b2 = await dentro(z2, 'Boro', gb); expect(rigaDi(a2, 'Boro')?.stato).toBe('collegato'); expect(rigaDi(b2, 'Aria')?.stato).toBe('collegato');
  a2.invia({ t: 'ignora', op: 'i1', nome: 'Boro', si: true }); await respira(200); b2.invia({ t: 'chat', canale: 'privato', a: 'Aria', testo: 'ehi' }); b2.invia({ t: 'gruppo', azione: 'invita', chi: eroe('Aria').id } as Comando); await respira(2000);
  expect(lette(a2)).toEqual([]); expect(rifiuti(b2)).toContain('sociale.non_accetta'); expect(a2.eventi.some((e) => e.t === 'gruppo' && 'invito' in e)).toBe(false);
  a2.cade(CHIUSURA.esco); await respira(40_000); const a3 = await dentro(z2, 'Aria', ga); b2.invia({ t: 'chat', canale: 'privato', a: 'Aria', testo: 'ehi?' }); await respira(300); expect(a3.chiuso).toBeNull(); expect(lette(a3)).toEqual([]);
}, 30_000);

test('amici e sussurri tra canali: si vedono, si parlano, si rispettano i blocchi, si tolgono da tutte e due le parti', async () => {
  const r = regno(), { z, gb, a } = await amiciNelCanale1(r), V2 = 'valle_lumeria/2', due = r.zona(V2);
  const b = linea(due); void b.entra('Boro', gb); await respira(4000); expect(b.chiuso).toBeNull(); expect(due.rapporto().giocatori).toBe(1);
  expect(rigaDi(a, 'Boro')).toMatchObject({ stato: 'collegato', canale: 2, mappa: 'valle_lumeria', classe: 'ninja' }); expect(rigaDi(a, 'Boro')).not.toHaveProperty('id'); expect(rigaDi(b, 'Aria')).toMatchObject({ stato: 'collegato', canale: 1 });
  a.invia({ t: 'chat', canale: 'privato', a: 'boro', testo: 'dove sei?' }); await respira(300); expect(lette(a)).toEqual(['Aria>Boro: dove sei?']); expect(lette(b)).toEqual(['Aria>Boro: dove sei?']);
  a.invia({ t: 'chat', canale: 'privato', a: 'Nessuno', testo: 'c\'è qualcuno?' }); await respira(300); expect(rifiuti(a)).not.toContain('sociale.non_qui'); await respira(1500); a.invia({ t: 'chat', canale: 'privato', a: 'Nessuno', testo: 'c\'è qualcuno?' }); await respira(300); expect(rifiuti(a)).toContain('sociale.non_qui');
  // un oggetto mostrato arriva anche di là; un gruppo no (il numero del capo vale solo nel suo canale)
  const uid = accese.flatMap((s) => [...s.mondo.giocatori.values()]).filter((e) => e.nome === 'Aria').flatMap((e) => Object.values(e.g!.stato.indossato)).find((x) => x)!.uid, viste = () => b.eventi.flatMap((e) => (e.t === 'chat' && e.testo.startsWith('[') ? [e.mostra] : []));
  await respira(1500); a.invia({ t: 'chat', canale: 'privato', a: 'Boro', testo: '[cosa]', mostra: { cosa: 'oggetto', uid } }); await respira(1800); a.invia({ t: 'chat', canale: 'privato', a: 'Boro', testo: '[gruppo]', mostra: { cosa: 'gruppo' } }); await respira(300); expect(viste()).toEqual([{ oggetto: expect.objectContaining({ uid }) }, undefined]);
  b.invia({ t: 'assente', si: true }); tra(61_000); await respira(500); expect(rigaDi(a, 'Boro')?.stato).toBe('assente'); b.invia({ t: 'assente', si: false });
  b.invia({ t: 'ignora', op: 'x', nome: 'Aria', si: true }); await respira(2000); a.invia({ t: 'chat', canale: 'privato', a: 'Boro', testo: 'mi senti?' }); await respira(300); expect(rifiuti(a)).toContain('sociale.non_accetta'); expect(lette(b)).toHaveLength(3);
  b.invia({ t: 'ignora', op: 'y', nome: 'Aria', si: false }); await respira(200); b.cade(CHIUSURA.esco); await respira(500); expect(rigaDi(a, 'Boro')?.stato).toBe('scollegato');
  const b2 = await dentro(due, 'Boro', gb); await respira(400); expect(rigaDi(a, 'Boro')?.canale).toBe(2); a.invia({ t: 'amico', azione: 'togli', nome: 'Boro' }); await respira(300); expect(rigaDi(b2, 'Aria')).toBeUndefined(); expect(b2.eventi.filter((e) => e.t === 'amici').at(-1)).toEqual({ t: 'amici', amici: [] });
  expect(z.rapporto().giocatori).toBe(1);
}, 30_000);

test('un canale caduto non lascia amici fantasma', async () => {
  const r = regno(), { gb, a } = await amiciNelCanale1(r), V2 = 'valle_lumeria/2', due = r.zona(V2);
  void linea(due).entra('Boro', gb); await respira(4000); expect(rigaDi(a, 'Boro')?.canale).toBe(2);
  const presenze = (r.env.PRESENZE as { getByName(n: string): InstanceType<typeof Presenze> }).getByName('solenne'); await presenze.segna(V2, 'un\'altra vita', [], []); tra(61_000); await respira(500); expect(rigaDi(a, 'Boro')?.stato).toBe('scollegato');
  expect(await presenze.dove('Aria')).toBe(V1); tra(200_000); expect(await presenze.dove('Aria')).toBeNull();
}, 30_000);

test("l'elenco dei personaggi dice dove si è fermato ognuno e quando", async () => {
  const r = regno(), z = r.zona(), g = await r.ospite(), a = await dentro(z, 'Aria', g), uno = async () => (await r.chiama('conto', {}, g)).personaggi[0] as { mappa: string; x: number; z: number; visto: number };
  a.cade(CHIUSURA.esco); await respira(500); const p = await uno(); expect(p.mappa).toBe('valle_lumeria'); expect(Math.abs(p.visto - Date.now())).toBeLessThan(2000); expect(Number.isFinite(p.x) && Number.isFinite(p.z)).toBe(true);
  const prima = p.visto; tra(2 * GIORNO); expect((await uno()).visto).toBe(prima); await dentro(z, 'Aria', g); expect((await uno()).visto).toBeGreaterThan(prima + GIORNO);
}, 30_000);

test("l'elenco dei personaggi dice anche che cosa ha addosso ognuno e il grado della sua Fama", async () => {
  const r = regno(), z = r.zona(), g = await r.ospite(), a = await dentro(z, 'Aria', g), uno = async () => (await r.chiama('conto', {}, g)).personaggi[0] as { aspetto: { arma?: string; armatura?: string; piuArma: number; piuArmatura: number }; fama: number; coperto?: boolean };
  a.cade(CHIUSURA.esco); await respira(500); const nata = await uno(); expect(nata.fama).toBe(0); expect(nata.coperto).toBeUndefined(); expect(nata.aspetto).toMatchObject({ piuArma: 0, piuArmatura: 0 });
  const q = r.conto(g) as unknown as { sql(t: string, ...v: string[]): { chiave: string; scheda: string }[] }, [riga] = q.sql('SELECT chiave, scheda FROM personaggio'), s = JSON.parse(riga!.scheda); Object.assign(s.salvato.stato, { fama: -5200 }); s.salvato.stato.indossato.arma = { ...s.salvato.stato.indossato.arma, uid: 'x1', id: 'spada_10', piu: 7 };
  q.sql('UPDATE personaggio SET scheda = ? WHERE chiave = ?', JSON.stringify(s), riga!.chiave); const poi = await uno(); expect(poi.fama).toBe(-2); expect(poi.aspetto).toMatchObject({ arma: 'spada_10', piuArma: 7 });
}, 30_000);

test('il viso scelto alla nascita resta: lo vedono gli altri, il conto e chi rientra; dopo non si cambia più', async () => {
  const r = regno(), z = r.zona(), g = await r.ospite(), viso = { volto: 3, tinta: 4, pelle: 1 }, come = { t: 'entra', nome: 'Aria', classe: 'ninja', corpo: 'f', regno: 'solenne', gettone: g } as const, b = await dentro(z, 'Bice', await r.ospite());
  const visto = (l: ReturnType<typeof linea>) => l.eventi.flatMap((e) => (e.t === 'appare' && e.e.nome === 'Aria' ? [e.e.fattezze] : [])), a = linea(z);
  await a.invia({ ...come, fattezze: { ...viso, capelli: 99 } }); await respira(300); expect(visto(a)[0]).toEqual(viso); expect(visto(b)[0]).toEqual(viso);
  a.cade(CHIUSURA.esco); await respira(500); expect((await r.chiama('conto', {}, g)).personaggi[0].fattezze).toEqual(viso);
  const c = linea(z); await c.invia({ ...come, fattezze: { volto: 1 } }); await respira(300); expect(visto(c)[0]).toEqual(viso);
}, 30_000);

// ---- cancellare un personaggio (docs/01.1). I giorni sono da approvare: qui si accende solo per provarla
const CANCELLA = DATI.regole.cancellazione, G = CANCELLA.giorni * GIORNO;
const accesa = (f: () => Promise<void>) => async () => { CANCELLA.approvato = true; try { await f(); } finally { CANCELLA.approvato = true; } };
/** un conto con l'e-mail e due personaggi, nessuno dei due in gioco */
async function conDue(r = regno(), email = 'due@posta.it') {
  const z = r.zona(), g = (await r.chiama('entra', { email, codice: (await r.chiama('codice', { email })).prova, dispositivo: r.d() })).gettone as string;
  /** il codice per cancellare, o per entrare se lo si chiede */ const codice = async (a = email, scopo = 'cancellare', chi = g) => { tra(61_000); return (await r.chiama('codice', { email: a, scopo }, chi)).prova as string };
  for (const n of ['Aria', 'Bice']) { const l = await dentro(z, n, g); dai(n, 'di-' + n); eroe(n).g!.stato.aurei = 500; l.cade(CHIUSURA.esco); await respira(200); }
  return { r, z, g, email, codice, cancella: (nome: string, c: string, a = email, chi = g) => r.chiama('cancella', { nome, email: a, codice: c }, chi), nomi: async () => (await r.chiama('conto', {}, g)).personaggi.map((p: any) => p.nome + (p.cancellato ? '!' : '')).sort().join() as string };
}
test('cancellare: spenta finché i giorni non sono approvati, il server risponde come se non ci fosse', async () => {
  expect(CANCELLA.approvato).toBe(true); CANCELLA.approvato = false; const d = await conDue(); expect(await d.r.chiama('codice', { email: d.email, scopo: 'cancellare' }, d.g)).toMatchObject({ stato: 404, motivo: 'niente_qui' }); expect(await d.cancella('Aria', await d.codice(d.email, 'entrare'))).toMatchObject({ stato: 404, motivo: 'niente_qui' }); expect((await d.r.chiama('tieni', { nome: 'Aria' }, d.g)).stato).toBe(404);
  const v = await d.r.chiama('conto', {}, d.g); expect(v.cancellazione).toBeUndefined(); expect(await d.nomi()).toBe('Aria,Bice'); expect(await d.r.conto(d.g).cancella('x', 'Aria')).toMatchObject({ ok: false });
});
test('cancellare: serve il codice arrivato all’e-mail di quel conto, vale una volta, e nessuno può farlo a un altro', accesa(async () => {
  const d = await conDue(), c = await d.codice(), falso = c === '000000' ? '000001' : '000000';
  expect((await d.cancella('Aria', falso)).motivo).toBe('codice_sbagliato'); expect((await d.r.chiama('cancella', { nome: 'Aria', email: d.email, codice: c })).stato).toBe(401); expect(await d.nomi()).toBe('Aria,Bice');
  tra(61_000); expect(await d.r.chiama('codice', { email: 'ladro@posta.it', scopo: 'cancellare' }, d.g)).toMatchObject({ motivo: 'email_diversa' });                       // a un estraneo quella lettera non parte nemmeno
  const suo = await d.codice('ladro@posta.it', 'entrare'); expect((await d.cancella('Aria', suo, 'ladro@posta.it')).motivo).toBe('codice_scaduto');                       // il gettone rubato non basta: serve la posta del padrone
  const dopo = await d.codice('ladro@posta.it', 'entrare'); expect((await d.r.chiama('entra', { email: 'ladro@posta.it', codice: dopo, dispositivo: d.r.d('ladro') })).nuovo).toBe(true);   // e quell'indirizzo non è rimasto legato a niente
  expect((await d.cancella('Nessuno', await d.codice())).motivo).toBe('richiesta'); const b = await d.codice(), f = await d.cancella('aria', b); expect(f).toMatchObject({ stato: 200, ok: true }); expect(f.scade - Date.now()).toBe(G);
  expect((await d.cancella('Bice', b)).motivo).toBe('codice_scaduto'); expect(await d.nomi()).toBe('Aria!,Bice'); expect((await d.r.chiama('conto', {}, d.g)).cancellazione).toBe(CANCELLA.giorni);
}));
test('cancellare: mentre aspetta non si gioca, si può tenere fino all’ultimo, poi se ne va con le sue cose e il registro torna', accesa(async () => {
  const d = await conDue(), conto = d.r.conto(d.g); await d.cancella('Aria', await d.codice()); expect((await dentro(d.z, 'Aria', d.g)).chiuso?.motivo).toBe('cancellato'); expect((await dentro(d.z, 'Bice', d.g)).chiuso).toBeNull();
  tra(G - 1000); expect(await d.r.chiama('tieni', { nome: 'Aria' }, d.g)).toMatchObject({ ok: true }); tra(2000); expect(await d.nomi()).toBe('Aria,Bice'); const a = await dentro(d.z, 'Aria', d.g); expect(a.chiuso).toBeNull(); expect(eroe('Aria').g!.stato.aurei).toBe(500); a.cade(CHIUSURA.esco); await respira(200);
  const di = (await d.cancella('Aria', await d.codice())).scade; tra(di - Date.now()); expect((await d.r.chiama('tieni', { nome: 'Aria' }, d.g)).ok).toBe(false); expect(await d.nomi()).toBe('Bice'); expect(await conto.controlla()).toEqual([]);
  const m = (await conto.movimenti(1))[0]!; expect(m).toMatchObject({ dove: 'ninja/aria', aurei: -500, perche: 'cancellato' }); expect(m.cose).toContain('di-Aria');
  const ladro = await d.r.ospite(); expect((await dentro(d.z, 'Aria', ladro)).chiuso?.motivo).toBe('nome_preso');                                              // il nome resta suo
  const n = linea(d.z); await n.invia({ t: 'entra', nome: 'Aria', classe: 'guerriero', corpo: 'm', regno: 'solenne', gettone: d.g }); await respira(200); expect(n.chiuso).toBeNull(); expect(eroe('Aria').g!.stato).toMatchObject({ classe: 'guerriero', livello: 1 }); expect(await conto.controlla()).toEqual([]);
}));
test('cancellare: non mentre gioca, non con la bancarella ancora piena; un ospite prima collega l’e-mail', accesa(async () => {
  const d = await conDue(), l = await dentro(d.z, 'Aria', d.g); expect((await d.cancella('Aria', await d.codice())).motivo).toBe('in_gioco'); l.cade(CHIUSURA.esco); await respira(200);
  const q = d.r.conto(d.g) as unknown as { sql(t: string, ...v: string[]): { scheda: string }[] }, s = JSON.parse(q.sql("SELECT scheda FROM personaggio WHERE chiave = 'ninja/aria'")[0]!.scheda), metti = (x: object) => q.sql("UPDATE personaggio SET scheda = ? WHERE chiave = 'ninja/aria'", JSON.stringify({ ...s, ...x }));
  metti({ banco: { zona: V1, id: 'b' } }); expect((await d.cancella('Aria', await d.codice())).motivo).toBe('bancarella'); metti({ compere: [{ id: 'c' }] }); expect((await d.cancella('Aria', await d.codice())).motivo).toBe('bancarella'); metti({}); expect((await d.cancella('Aria', await d.codice())).ok).toBe(true);
  const g = await d.r.ospite(), o = await dentro(d.z, 'Cora', g); o.cade(CHIUSURA.esco); await respira(200); expect((await d.r.chiama('codice', { email: 'cora@posta.it', scopo: 'cancellare' }, g)).motivo).toBe('email_diversa'); expect((await d.r.chiama('conto', {}, g)).personaggi).toHaveLength(1);
}));
test('cancellare: se il personaggio gioca o ha la bancarella lo si dice prima di consumare il codice, che resta buono', accesa(async () => {
  const d = await conDue(), l = await dentro(d.z, 'Aria', d.g), c = await d.codice(); expect((await d.cancella('Aria', c)).motivo).toBe('in_gioco'); expect((await d.cancella('Nessuno', c)).motivo).toBe('richiesta'); l.cade(CHIUSURA.esco); await respira(200);
  const q = d.r.conto(d.g) as unknown as { sql(t: string, ...v: string[]): { scheda: string }[] }, s = q.sql("SELECT scheda FROM personaggio WHERE chiave = 'ninja/aria'")[0]!.scheda, metti = (x: string) => q.sql("UPDATE personaggio SET scheda = ? WHERE chiave = 'ninja/aria'", x);
  metti(JSON.stringify({ ...JSON.parse(s), banco: { zona: V1, id: 'b' } })); expect((await d.cancella('Aria', c)).motivo).toBe('bancarella'); metti(s); expect((await d.cancella('Aria', c)).ok).toBe(true); expect(await d.nomi()).toBe('Aria!,Bice');
}));
test('il codice vale solo per lo scopo per cui è stato chiesto, e anche gli sbagli si contano a parte', accesa(async () => {
  const d = await conDue(), entra = (codice: string) => d.r.chiama('entra', { email: d.email, codice, dispositivo: d.r.d() }), falso = (c: string) => (c === '000000' ? '000001' : '000000');
  const e = await d.codice(d.email, 'entrare'); expect((await d.cancella('Aria', e)).motivo).toBe('codice_scaduto'); expect(await d.nomi()).toBe('Aria,Bice');                      // quello per entrare non cancella
  const c = await d.codice(); expect((await entra(c)).gettone).toBeUndefined(); for (let i = 0; i < 4; i++) await d.cancella('Aria', falso(c)); expect((await d.cancella('Aria', falso(c))).motivo).toBe('troppi_tentativi'); expect((await d.cancella('Aria', c)).motivo).toBe('troppi_tentativi');
  const e2 = await d.codice(d.email, 'entrare'); expect((await entra(falso(e2))).rimasti).toBe(4); expect((await d.cancella('Aria', c)).motivo).toBe('troppi_tentativi'); expect((await entra(e2)).gettone).toBeTruthy();                               // gli sbagli di là non contano di qua, e un codice nuovo per entrare non riapre l'altro
  expect((await d.r.chiama('codice', { email: d.email, scopo: 'altro' })).motivo).toBe('richiesta');
}));
test('la lettera dice a che cosa serve il codice, in italiano e in inglese; quella per cancellare parte solo da chi è dentro al conto', accesa(async () => {
  const scritte: string[] = [], spia = vi.spyOn(console, 'log').mockImplementation((...x) => { scritte.push(x.join(' ')); }); try {
    const d = await conDue(); expect(scritte.at(-1)).toMatch(/entrare.*sign in/i); await d.codice(); expect(scritte.at(-1)).toMatch(/cancellare un personaggio.*delete a character/i); expect(scritte.at(-1)).toMatch(/\d{6}/);
    tra(61_000); const n = scritte.length; expect((await d.r.chiama('codice', { email: d.email, scopo: 'cancellare' })).stato).toBe(401); expect(scritte).toHaveLength(n);
  } finally { spia.mockRestore(); }
}));
