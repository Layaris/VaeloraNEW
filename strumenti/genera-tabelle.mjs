// Riempie le tabelle dei documenti partendo dai file in dati/, così i testi e il gioco dicono sempre la stessa cosa.
// Uso:  node strumenti/genera-tabelle.mjs            aggiorna docs/*.md
//       node strumenti/genera-tabelle.mjs --controlla  esce con errore se qualche tabella è vecchia
// Nei documenti:  <!-- TABELLA:nome --> ... <!-- /TABELLA -->
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MOLT_PIU, potenzaAbilita, espGruppo } from './formule.mjs';

const RADICE = join(dirname(fileURLToPath(import.meta.url)), '..');
const leggi = (n) => JSON.parse(readFileSync(join(RADICE, 'dati', n), 'utf8'));
const it = (v, d = 0) => Number(v).toLocaleString('it-IT', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' });
const pc = (v, d = 0) => (v > 0 ? '+' : '') + it(v * 100, d) + '%';
const dec = (v, minimo = 0) => { const s = String(Math.round(v * 1000) / 1000); return Math.max(minimo, s.includes('.') ? s.split('.')[1].length : 0); };   // quanti decimali servono per non arrotondare
const pcs = (v) => pc(v, dec(v * 100));
const riga = (...c) => '| ' + c.map((x) => String(x ?? '').replace(/\|/g, '/')).join(' | ') + ' |';
const tab = (testa, righe) => [riga(...testa), '|' + testa.map(() => '---').join('|') + '|', ...righe].join('\n');
const maiu = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const T = {};
const stat = { attacco: 'attacco', difesa: 'difesa', critico: 'critico', corsa: 'corsa', velocitaAttacco: 'velocità attacco', furtoVita: 'furto vita', vitaAlSecondo: 'vita al secondo', riflesso: 'riflesso' };

T['classi'] = () => {
  const { classi } = leggi('classi.json');
  return tab(['Classe', 'Ruolo', 'Armi', 'Vita', 'Mana', 'Caratteristiche', 'Vie (dottrine)'], classi.map((c) => riga(`**${c.nome}**`, c.ruolo, c.armi.map((a) => a.tipo).join(', '), 'x' + it(c.vita, 2), 'x' + it(c.mana, 2), c.principali.map((p) => ({ for: 'Forza', des: 'Destrezza', int: 'Intelligenza', vit: 'Vitalità' })[p]).join(', '), c.dottrine.map((d) => d.nome).join(' / '))));
};
T['abilita'] = () => {
  const { classi, arteSuprema } = leggi('classi.json');
  const out = [];
  for (const c of classi) {
    out.push(`### ${c.nome}`, '', `${maiu(c.ruolo)}. Armi: ${c.armi.map((a) => `${a.tipo} (portata ${it(a.portata, 1)} m, danno x${it(a.att, 2)}, ${it(a.colpiAlSecondo, 2)} colpi al secondo${a.colpo ? `, colpo normale x${it(a.colpo, 2)}` : ''}${a.abilita ? `, abilità ${a.abilitaDi ? 'della ' + c.dottrine.find((d) => d.id === a.abilitaDi).nome + ' ' : ''}x${it(a.abilita, 2)}` : ''})`).join(', ')}.`, '',
      `**Abilità di base (livello 2): ${c.arteBase.nome}**, ${c.arteBase.forma}, danno x${it(c.arteBase.coefficiente, 1)}, ricarica ${c.arteBase.ricarica} s.`, '');
    for (const d of c.dottrine) {
      out.push(`#### ${d.nome} (${d.stile}; colori: ${d.colore})`, '');
      if (d.attaccoBase) out.push(`**Colpo base di questa Via: ${d.attaccoBase.nome}**, portata ${it(d.attaccoBase.portata)} m, danno x${it(d.attaccoBase.att, 2)}, ${it(d.attaccoBase.colpiAlSecondo, 2)} colpi al secondo. ${d.attaccoBase.descrizione}`, '');
      const at = d.abilita.filter((a) => a.tipo === 'attacco'), po = d.abilita.filter((a) => a.tipo !== 'attacco');
      out.push(tab(['Attacco', 'Forma', 'Danno', 'Colpi', 'Ricarica', 'Mana', 'Cosa fa', 'Varianti al grado B (se ne sceglie una)'], at.map((a) => riga(`**${a.nome}**`, a.forma, 'x' + it(a.coefficiente, dec(a.coefficiente, 1)), a.colpi, a.ricarica + ' s', a.mana + '%', a.descrizione, a.varianti.join('<br>')))), '');
      out.push(tab(['Potenziamento', 'Su chi', 'Durata', 'Ricarica', 'Effetto livello 1 / C / B / A / S', 'Cosa fa', 'Varianti al grado B (se ne sceglie una)'], po.map((a) => {
        const eff = a.cura ? 'cura ' + ['1', 'C', 'B', 'A', 'S'].map((g) => it(a.cura[g] * 100, dec(a.cura[g] * 100)) + '%').join(' / ') + ' della vita' : a.bonus.map((b) => stat[b.stat] + ' ' + ['1', 'C', 'B', 'A', 'S'].map((g) => pcs(b.valori[g])).join(' / ')).join('<br>');
        return riga(`**${a.nome}**`, a.bersaglio, a.durata ? a.durata + ' s' : 'subito', a.ricarica + ' s', eff, a.descrizione, a.varianti.join('<br>'));
      })), '');
      out.push(`**Arte Suprema (livello ${arteSuprema.livello}, ricarica ${arteSuprema.ricarica} s):** ${arteSuprema.elenco[d.id]}.`, '');
    }
  }
  return out.join('\n').trimEnd();
};
T['gradi'] = () => tab(['Grado', 'Come si ottiene', 'Livello minimo', 'Potenza del danno'], [
  riga('Livelli 1-10', '1 punto abilità per livello', '5', `x${it(potenzaAbilita(1), 2)} → x${it(potenzaAbilita(10), 2)}`),
  riga('**C** (bronzo)', 'automatico quando metti il decimo punto', '11', `x${it(potenzaAbilita(10, 'C', 0), 2)} → x${it(potenzaAbilita(10, 'C', 9), 2)} mentre leggi`),
  riga('**B** (argento)', '10 letture riuscite di quell\'abilità (7 volte su 10)', '25', `x${it(potenzaAbilita(10, 'B', 0), 2)} → x${it(potenzaAbilita(10, 'B', 9), 2)}; scegli la variante`),
  riga('**A** (oro)', 'altre 10 letture riuscite (5 volte su 10)', '45', `x${it(potenzaAbilita(10, 'A', 0), 2)} → x${it(potenzaAbilita(10, 'A', 9), 2)}; effetti ricchi`),
  riga('**S** (luce del regno)', '10 Pietre del Ricordo', '75', `x${it(potenzaAbilita(10, 'S'), 2)}; effetto unico e bordo animato`)]);
T['gruppo-esperienza'] = () => {
  const g = leggi('gruppo.json'), resa = [0, 1, 0.94, 0.90, 0.87, 0.84, 0.81, 0.78, 0.75];
  return tab(['Giocatori', 'Bonus totale', 'Quota a testa (divisione equa)', 'Velocità di crescita rispetto a chi gioca da solo'], Object.entries(g.bonusEsperienza).map(([n, b]) => riga(n, pc(b), it((1 + b) / n * 100, 1) + '%', 'x' + it(resa[n] * (1 + b) * (n > 1 ? 1.05 : 1), 2))));
};
T['esempi-esperienza'] = () => {
  const { livelli } = leggi('curva-livelli.json'), sal = (l) => livelli[l - 1].expPerSalire;
  const casi = [
    ['Da solo, livello 40, mostro 40', { mostroLv: 40, livelli: [40] }],
    ['In 4, tutti al 40, mostro 40, divisione equa', { mostroLv: 40, livelli: [40, 40, 40, 40] }],
    ['In 8, tutti al 40, mostro 40, divisione equa, Affiatamento +10%', { mostroLv: 40, livelli: Array(8).fill(40), affiatamento: 0.10 }],
    ['30, 35 e 42 insieme, mostro 36, divisione per livello', { mostroLv: 36, livelli: [30, 35, 42], modo: 'livello' }],
    ['30, 35 e 42 insieme, mostro 36, divisione equa', { mostroLv: 36, livelli: [30, 35, 42] }],
    ['Un 50 traina un 32 contro un mostro 50', { mostroLv: 50, livelli: [50, 32] }],
    ['Un 50 traina un 32 contro un CAPO di livello 58', { mostroLv: 58, livelli: [50, 32], moltTipo: 90 }]];
  const quota = (x, l) => { const q = x / sal(l) * 100; return it(q, q >= 1 ? 1 : 3) + '%'; };
  return tab(['Caso', 'Esperienza di ognuno', 'Quanto riempie la barra di ognuno'], casi.map(([n, c]) => {
    const v = espGruppo({ ...c, expPerSalire: sal }), uguali = new Set(v).size === 1 && v.length > 1;
    return uguali ? riga(n, `${it(v[0])} a testa`, quota(v[0], c.livelli[0]) + ' a testa')
      : riga(n, v.map((x, i) => (v.length > 1 ? `liv. ${c.livelli[i]}: ` : '') + it(x)).join('<br>'), v.map((x, i) => (v.length > 1 ? `liv. ${c.livelli[i]}: ` : '') + quota(x, c.livelli[i])).join('<br>'));
  }));
};
T['ruoli'] = () => {
  const g = leggi('gruppo.json');
  return tab(['Ruolo', 'Cosa migliora', 'Comando 5', 'Comando 10', 'Comando 15', 'Comando 20'], g.ruoli.map((r) => riga(`**${r.nome}**`, r.effetto, ...['5', '10', '15', '20'].map((k) => r.valori[k] ? pc(r.valori[k]) : '-'))));
};
T['livelli'] = () => {
  const { livelli } = leggi('curva-livelli.json');
  return tab(['Livello', 'Esperienza per salire', 'Tempo per quel livello, da soli', 'Ore totali per arrivarci', 'Vita / Attacco / Difesa tipici', 'Mostro normale: vita / esperienza / Aurei'], [1, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 99, 100].map((l) => {
    const c = livelli[l - 1], g = c.giocatoreTipico, m = c.mostro, min = c.minutiDaSolo;
    return riga(l, c.expPerSalire ? it(c.expPerSalire) : '-', min ? (min < 90 ? it(min, min < 15 ? 1 : 0) + ' min' : it(min / 60, 1) + ' ore') : '-', it(c.oreTotali, c.oreTotali < 100 ? 1 : 0), `${it(g.vita)} / ${it(g.attacco)} / ${it(g.difesa)}`, `${it(m.vita)} / ${it(m.esperienza)} / ${it(m.aurei)}`);
  }));
};
T['potenziamento'] = () => {
  const p = leggi('potenziamento.json');
  return tab(['Passo', 'Riuscita', 'Aurei (oggetto fino al livello 15)', 'Materiali della zona', 'Schegge Mistiche', 'Cuore di Pietra', 'Statistiche dell\'oggetto dopo'], p.passi.map((s) => riga(`+${s.da} → +${s.da + 1}`, it(s.riuscita * 100) + '%', it(s.aurei), s.materiali, s.schegge || '-', s.cuori || '-', 'x' + it(MOLT_PIU[s.da + 1], 2))));
};
T['serie'] = () => {
  const o = leggi('oggetti.json');
  return tab(['Livello', 'Serie', 'Come si riconosce', 'Materiale per potenziarla'], o.serie.map((s) => riga(s.livello, `**${s.nome}**`, s.aspetto, s.materialePotenziamento)));
};
T['rarita'] = () => {
  const o = leggi('oggetti.json');
  return tab(['Rarità', 'Colore', 'Statistiche base', 'Incisioni massime', 'Alla caduta'], o.rarita.map((r) => riga(`**${r.nome}**`, r.colore, 'x' + it(r.base, 2), r.incisioniMassime, r.incisioniAllaCaduta)));
};
T['incisioni'] = () => {
  const i = leggi('incisioni.json');
  return tab(['Pezzo', 'Incisioni possibili (valore massimo al livello 99)'], Object.entries(i.perSlot).map(([s, v]) => riga(`**${maiu(s)}**`, Object.entries(v).map(([k, n]) => k.endsWith('-%') ? `${k.replace(' -%', '')} -${n}%` : k.endsWith('%') ? `${k.replace(' %', '')} +${n}%` : `${k} +${it(n)}`).join(', '))));
};
T['frammenti'] = () => {
  const f = leggi('frammenti-eco.json');
  const r = (d, o) => Object.entries(o).map(([k, v]) => riga(d, k, ...v.map((x) => it(x, x % 1 ? 1 : 0))));
  return tab(['Dove', 'Frammento', 'I', 'II', 'III', 'IV', 'V'], [...r('Arma, mano secondaria', f.arma), ...r('Armatura', f.difesa)]);
};
T['mappe'] = () => {
  const { mappe } = leggi('mappe.json');
  return tab(['Mappa', 'Livelli', 'Lato', 'Ambiente', 'Centro', 'PvP', 'Dungeon', 'Pietre'], mappe.map((m) => riga(`**${m.nome}**<br>${m.regno}`, m.livelli.join('-'), m.lato + ' m', m.bioma, m.centro, m.pvp, m.dungeon.length ? m.dungeon.map((d) => leggi('dungeon.json').dungeon.find((x) => x.id === d).nome).join(', ') : '-', m.pietre.join(', ') || '-')));
};
T['mostri'] = () => {
  const { mostri } = leggi('mostri.json'), { mappe } = leggi('mappe.json'), out = [];
  const tipo = { normale: 'normale', veloce: 'veloce', robusto: 'robusto', tiratore: 'tiratore', incantatore: 'incantatore', elite: '**élite**', capo: '**CAPO**', boss_dungeon: '**BOSS**' };
  const zone = mappe.flatMap((m) => m.zone.map((z) => ({ ...z, mappa: m.nome })));
  zone.splice(4, 0, { id: 'cripta', nome: 'Cripta di Lumeria (dungeon)', mappa: 'Valle di Lumeria', livelli: [20, 25] });
  for (const z of zone) {
    const l = mostri.filter((m) => m.zona === z.id), g = l.some((m) => m.gemelloUmbrar);
    out.push(`### ${z.mappa}: ${z.nome} (${z.livelli.join('-')})`, '', tab(['Liv.', 'Mostro', 'Tipo', 'Comportamento', ...(g ? ['Gemello nella mappa di Umbrar'] : [])], l.map((m) => riga(m.livello, `**${m.nome}**`, tipo[m.tipo], m.comportamento, ...(g ? [m.gemelloUmbrar] : [])))), '');
  }
  return out.join('\n').trimEnd();
};
T['tipi-mostro'] = () => {
  const { tipi } = leggi('mostri.json');
  return tab(['Tipo', 'Vita', 'Attacco', 'Esperienza', 'Aurei', 'Ricompare dopo'], Object.entries(tipi).map(([k, v]) => riga(k.replace('_', ' di '), typeof v.vita === 'number' ? 'x' + it(v.vita, v.vita % 1 ? 1 : 0) : 'per giocatori', 'x' + it(v.attacco, 2), 'x' + it(v.esperienza, v.esperienza % 1 ? 2 : 0), 'x' + it(v.aurei, v.aurei % 1 ? 1 : 0), v.ricomparsa ? (v.ricomparsa >= 3600 ? v.ricomparsa / 3600 + ' ore' : v.ricomparsa >= 60 ? v.ricomparsa / 60 + ' min' : v.ricomparsa + ' s') : '-')));
};
T['pietre'] = () => {
  const p = leggi('pietre-mistiche.json'), { mostri } = leggi('mostri.json'), { livelli } = leggi('curva-livelli.json');
  const n = Object.fromEntries(mostri.map((m) => [m.id, m.nome]));
  return tab(['Livello', 'Pietra', 'La sua legge', 'Chi evoca', 'Vita', 'Colore'], p.pietre.map((x) => riga(x.livello, `**${x.nome}**`, x.legge, x.mostri.map((m) => n[m]).join(', '), it(livelli[x.livello - 1].vitaPietra), x.colore)));
};
T['pietre-speciali'] = () => tab(['Pietra speciale', 'Quando', 'Cosa cambia'], leggi('pietre-mistiche.json').tipiSpeciali.map((x) => riga(`**${x.nome}**`, x.quanto, x.cosa)));
T['dungeon'] = () => {
  const { dungeon } = leggi('dungeon.json');
  return dungeon.map((d) => [`### ${d.nome}`, '', `**Livello** ${d.livello} (consigliato ${d.consigliato.join('-')}) · **Giocatori** ${d.giocatori.join('-')} · **Durata** ${d.durataMinuti[0] === d.durataMinuti[1] ? d.durataMinuti[0] : d.durataMinuti.join('-')} minuti (massimo ${d.limiteMinuti}) · **Attesa** ${d.attesaOre ? d.attesaOre + ' ore' : 'nessuna'}`, '', `**Ingresso:** ${d.ingresso}.`, '', '**Sale:**', ...d.sale.map((s) => '- ' + s), '', '**Boss:**', ...d.boss.map((b) => `- **${b.nome}** (livello ${b.livello}): ${b.meccaniche.join('; ')}.`), '', `**Premi:** ${d.premi}.`].join('\n')).join('\n\n');
};
T['storia'] = () => leggi('missioni-storia.json').atti.map((a) => [`### Atto ${a.n}. ${a.titolo} (${a.livelli.join('-')})`, '', `**Dove:** ${a.dove}. ${a.trama}`, '', ...a.passaggi.map((p) => '- ' + p), '', `**Premio:** ${a.premio}.`].join('\n')).join('\n\n');
T['tipi-missione'] = () => tab(['Tipo', 'Quante', 'Premio', 'Regola'], leggi('missioni-storia.json').tipi.map((t) => riga(`**${t.nome}**`, t.quante, t.premio, t.regola)));
T['ricerche'] = () => tab(['Livello', 'Ricerca', 'Cosa portare', 'Da chi', 'Bonus permanente'], leggi('ricerche.json').elenco.map((r) => riga(r.livello, `**${r.nome}**`, `${r.quanti} x ${r.oggetto}`, r.da, r.bonus)));
T['compagnia'] = () => { const c = leggi('compagnie.json'); return tab(['Abilità di Compagnia', 'Effetto', 'Gradi'], c.abilita.map((a) => riga(`**${a.nome}**`, a.effetto, a.massimo))) + '\n\n' + tab(['Guerra', 'Regole'], c.guerre.modi.map((g) => riga(`**${g.nome}**`, g.regole))); };
T['eventi'] = () => { const e = leggi('eventi.json'); const r = [];
  for (const x of e.giornalieri) r.push(riga(`**${x.nome}**`, 'ogni giorno ' + x.ore.join(' e '), x.durata + ' min', x.cosa));
  for (const x of e.settimanali) r.push(riga(`**${x.nome}**`, x.quando, x.durata >= 1440 ? 'tutto il giorno' : x.durata + ' min', x.cosa));
  for (const x of e.mensili) r.push(riga(`**${x.nome}**`, 'una volta al mese', '2-3 giorni', x.cosa));
  for (const x of e.bossMondiali) r.push(riga(`**${x.nome}**`, `ogni ${x.ogniOre.join('-')} ore`, 'finché cade', `boss mondiale, ${x.mappa}`));
  return tab(['Evento', 'Quando', 'Durata', 'Cosa succede'], r); };
T['aurei'] = () => tab(['Livello', 'Aurei all\'ora (lordi)', 'Netti dopo le pozioni', 'Ore per un pezzo a +5', 'a +7', 'a +9'], leggi('economia.json').perLivello.map((e) => riga(e.livello, it(e.aureiOra), it(e.nettoOra), it(e.orePerPiu5, 1), it(e.orePerPiu7, 1), it(e.orePerPiu9, 1))));
T['conteggi'] = () => {
  const m = leggi('mostri.json').mostri.filter((x) => !x.compagno), c = leggi('classi.json').classi;
  return tab(['Cosa', 'Quanto'], [riga('Classi / Vie / abilità', `${c.length} / ${c.length * 2} / ${c.reduce((s, x) => s + x.dottrine.reduce((q, d) => q + d.abilita.length, 0), 0)} (più ${c.length} di base e ${c.length * 2} Arti Supreme)`), riga('Mostri', `${m.length} schede, ${new Set(m.map((x) => x.modelloBase)).size} modelli base, più le versioni gemelle di Umbrar`), riga('Pietre Mistiche', `${leggi('pietre-mistiche.json').pietre.length} livelli più ${leggi('pietre-mistiche.json').tipiSpeciali.length} speciali`), riga('Mappe', `${leggi('mappe.json').mappe.length} (due hanno la gemella di Umbrar: 12 da costruire)`), riga('Dungeon', leggi('dungeon.json').dungeon.length), riga('Serie di equipaggiamento', leggi('oggetti.json').serie.length), riga('Cacce', leggi('missioni-caccia.json').cacce.length)]);
};

// ---- equilibrio tra le Vie: numeri scritti da strumenti/duelli.mjs
T['duelli'] = () => {
  const r = leggi('risultati-duelli.json'), lv = Object.keys(r.vie[0].vittorie);
  return tab(['Via', 'Classe', ...lv.map((l) => 'Livello ' + l), 'Media'], [...r.vie.map((v) => riga(`**${v.nome}**`, v.classe, ...lv.map((l) => it(v.vittorie[l], 1) + '%'), `**${it(v.media, 1)}%**`)),
    riga('Durata media di un duello', '', ...lv.map((l) => it(r.durataMediaSecondi[l]) + ' s'), ''),
    riga('Lo scontro più sbilanciato', '', ...lv.map((l) => { const s = r.scontroPeggiore[l]; const piu = Math.round(100 - s.v); return `${s.contro} batte ${s.chi} ${piu} a ${100 - piu}`; }), '')]);
};
T['matrice-duelli'] = () => {
  const r = leggi('risultati-duelli.json'), corto = (v) => v.nome.replace(/^Via (dell'|della |dello |del )/, '');
  return tab(['Livello 99', ...r.vie.map(corto)], r.vie.map((a) => riga(`**${corto(a)}**`, ...r.vie.map((b) => a.id === b.id ? '-' : it(r.matrice99[a.id][b.id]) + '%'))));
};
T['farming-vie'] = () => {
  const r = leggi('risultati-duelli.json'), lv = Object.keys(r.vie[0].farming);
  return tab(['Via', ...lv.map((l) => 'Livello ' + l)], [...r.vie.map((v) => riga(`**${v.nome}**`, ...lv.map((l) => it(v.farming[l], 1)))),
    riga('Scarto tra la più veloce e la più lenta', ...lv.map((l) => it(r.scartoFarming[l]) + '%'))]) + '\n\nÈ il ritmo ideale contro branchi da 5, senza pause né altri giocatori. La curva dei livelli ne conta di meno (da 16 a 22 al minuto), per prudenza.';
};

const controlla = process.argv.includes('--controlla');
let vecchie = 0, usate = new Set();
for (const f of ['MASTERPROMPT.md', ...readdirSync(join(RADICE, 'docs')).filter((x) => x.endsWith('.md')).map((x) => join('docs', x))]) {
  const p = join(RADICE, f); let s; try { s = readFileSync(p, 'utf8'); } catch { continue; }
  const n = s.replace(/<!-- TABELLA:([\w-]+) -->[\s\S]*?<!-- \/TABELLA -->/g, (_, nome) => { if (!T[nome]) throw new Error(`${f}: tabella sconosciuta ${nome}`); usate.add(nome); return `<!-- TABELLA:${nome} -->\n${T[nome]()}\n<!-- /TABELLA -->`; });
  if (n !== s) { vecchie++; if (!controlla) writeFileSync(p, n); console.log((controlla ? 'VECCHIO ' : 'aggiornato ') + f); }
}
console.log(`tabelle usate: ${usate.size}/${Object.keys(T).length}`, Object.keys(T).filter((x) => !usate.has(x)).join(', '));
if (controlla && vecchie) process.exit(1);
