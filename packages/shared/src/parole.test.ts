import { expect, test } from 'vitest';
import en from '../../../content/testi/en.json' with { type: 'json' };
import nomiEn from '../../../content/testi/en-nomi.json' with { type: 'json' };
import it from '../../../content/testi/it.json' with { type: 'json' };
import { DATI, MOSTRI } from './dati.ts';
import { copri, nomeNo, offende, riservato } from './parole.ts';

const righe = (t: string) => t.trim().split(/\s*\n\s*/);
const foglie = (v: unknown): string[] => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(foglie) : []);
const tuttoCoperto = (t: string) => !/[\p{L}\p{N}]/u.test(copri(t));

test('le parole offensive si coprono, scritte in tutti i modi', () => {
  for (const t of righe(`cazzo
    CAZZO
    CaZzO
    càzzò
    c4zz0
    c@zz0
    caaazzzooo
    cazzzzzo
    c a z z o
    c.a.z.z.o
    c-a-z-z-o
    c_a_z_z_o
    c . a . z . z . o
    ca.zzo
    caz zo
    сazzо
    саzzо
    ｃａｚｚｏ
    𝓬𝓪𝔃𝔃𝓸
    ⓒⓐⓩⓩⓞ
    🅲🅰🆉🆉🅾
    c​a​z​z​o
    c­azzo
    kazzo
    vaffanculo
    v4ff4ncul0
    stronzo
    str0nz1
    s t r o n z o
    stro nzo
    coglioni
    c0gl10ne
    merda
    m3rd4
    m e r d a
    puttana
    put.tana
    pu tta na
    culo
    cu1o
    c u l o
    kulo
    frocio
    fr0c10
    troia
    tr01a
    zoccola
    porco dio
    porcodio
    p0rc0 d10
    PORCO  DIO
    p.o.r.c.o d.i.o
    dio cane
    diocane
    d1o c4ne
    porca madonna
    fuck
    FUCK
    f.u.c.k
    f u c k
    fuuuuck
    phuck
    fսck
    shit
    sh1t
    5h1t
    $hit
    s h i t
    bitch
    b1tch
    bi7ch
    cunt
    asshole
    a$$hole
    a s s h o l e
    motherfucker
    nigger
    n1gg3r
    faggot
    f4gg0t
    whore
    kill yourself`)) expect(copri(t), JSON.stringify(t)).toSatisfy(() => tuttoCoperto(t));
});

test('si copre solo la parola, tutta intera, e il resto della frase resta com\'era', () => {
  for (const [t, atteso] of [
    ['ma che cazzo dici?', 'ma che ***** dici?'], ['sei uno Stronzo!!!', 'sei uno *******!!!'], ['vai a fare in culo, dai', 'vai a fare in ****, dai'], ['non rompere i c0gl10n1 a me', 'non rompere i ******** a me'], ['che c a z z o vuoi', 'che * * * * * vuoi'],
    ['mi hai incazzato', 'mi hai *********'], ['you are a bitch, ok?', 'you are a *****, ok?'], ['wtf, holy shit man', 'wtf, holy **** man'], ['porco dio che drop', '***** *** che drop'], ['merda. 100k, cazzo', '*****. 100k, *****'], ['"culo"', '"****"'], ['c🙂i🙂a🙂o', 'c🙂i🙂a🙂o'], ['', ''], ['   ', '   '],
  ] as const) expect(copri(t)).toBe(atteso);
  const t = 'vendo spada +7'; expect(copri(t)).toBe(t);
});

test('nessun falso allarme sulle parole buone che ne contengono una cattiva', () => {
  for (const t of righe(`Vado a Scunthorpe con Cassandra
    ho il titolo di classe e passo la bassa stagione
    raccogliono salvia e accogliono tutti, poi sciogliono il gruppo
    la maglia biancazzurra del biscazziere
    un cazzotto e una cazzuola
    ti ho incazzottato
    il rinculo della balestra
    culla, cultura, cullare, ridicolo, veicolo, oculo, Ercole
    inculcare un'idea
    un minuto di ritardo, l'effetto ritardato
    pasta alla puttanesca, penne al sugo, pene d'amore, annali del regno, anno nuovo, analisi, canale
    il cavallo di Troia e la guerra di Troia
    il Montenegro e un negroni
    cime di rape, fichi, fiche da poker
    lo stronzio è un metallo
    spada bastarda a due mani
    due zoccoli di cavallo
    ho perso la pazienza, ragazzo
    Mio dio, cane feroce!
    oh dio che bello, cane e lupo
    un porcospino, dio mio
    assassino, assalto, assist, passo, tassa, masse, cassa
    pass the class, assess the grass, bass, assassin
    let's hit the boss, it's hit, he's hit
    the pen is on the table
    who re-rolled?
    cocktail, peacock, hancock
    shiitake e shitake
    snigger, niggardly, whittle, rapping, therapist
    Essex, Sussex, Middlesex, sextant
    chink in the armor
    spic and span
    a scrap of paper, grape, drape, scrape
    analysis, canal, banal
    push it to the limit, wash it
    Fukuoka, Osaka, Yoshitaka
    dal 15 al 17, 100k, x2, +7, a55, 455, 4 5 5, 5:51 UTC
    1.000.000 Aurei x 3
    vendo c. 200 zanne, p. es. 5 l'una
    lfg cripta 20+ serve cura
    il Re Sepolto droppa, Ramiro no
    Merdeka
    сало, привет, мир
    你好 こんにちは 안녕
    :) :D xD ^^ <3 >:( ¯\\_(ツ)_/¯
    aaaaaaaaaaaah nooooooo siiiiiii ahahahahah lolllll`)) expect(copri(t)).toBe(t);
  // tutti i testi del gioco, nelle due lingue, e i nomi di mostri e oggetti
  for (const t of [...foglie(it), ...foglie(en), ...foglie(nomiEn), ...Object.keys(nomiEn), ...[...MOSTRI.values()].map((m) => m.nome), ...foglie(DATI.oggetti)]) expect(copri(t)).toBe(t);
});

test('nomi: innocenti sì, offensivi no', () => {
  for (const n of righe(`Annalisa
    Assunta
    Cassandra
    Penelope
    Dickens
    Dick
    Cazzaniga
    Culotta
    Negroni
    Ada Negri
    Titania
    Sexton
    Wankel
    Matsushita
    Yoshito
    Hancock
    Analia
    Orsola
    Nerina
    Aurelia
    Daniele
    Dev
    Isis
    Cristo
    Dio
    Fuksia
    D'Angelo
    Jean-Luc
    Lupo 77
    Capitan Nemo
    Capitano Rossi
    Cavaliere Solenne
    Re Artù
    Drago Rosso
    Modesto
    Moderato
    Badminton
    Moody
    Serverino
    Ombra
    Provaluna
    Finto Aaa
    Łukasz
    Şebnem
    Иван
    さくら`)) expect(nomeNo(n), n).toBeNull();
  for (const n of righe(`Cazzo
    Il Cazzone
    C4zz0ne
    Caz-zo
    C a z z o
    xXculoXx
    MrCulo
    Culo99
    Stronzetto
    Putt4na
    Porco Dio
    Dio Cane
    Hitler
    H1tl3r
    Nazi
    Naziskin
    Benito Mussolini
    Pornostar
    Fuckyou
    Fuck You
    BigDick
    Assh0le
    N1gga
    Bastardo
    Penis
    Sесs 0 Cazzо`)) expect(nomeNo(n), n).toBe('nome_vietato');
  expect(offende('Fuffi')).toBe(false); expect(offende('Merdina')).toBe(true);
});

test('nomi riservati: chi gestisce il gioco, i personaggi, i capi, i regni e il gioco stesso', () => {
  for (const n of righe(`GM
    GM Paolo
    GMPaolo
    Paolo-GM
    G M
    Gm1
    Admin
    4dm1n
    ADMIN
    Αdmin
    xAdminx
    Amministratore
    Moderatore
    MOD Luca
    Staff
    Assistenza
    Supporto
    Sistema
    Server
    Vaelora
    VaeloraTeam
    Va3lora
    V a e l o r a
    Solenne
    Umbrar
    S0lenne
    Fabbro
    Il Fabbro
    IlFabbro
    Lo Stalliere
    Il Saggio
    The Blacksmith
    Ramiro
    Ramiro Cenere
    R4miro
    Rаmiro
    Varro
    Re Sepolto
    Il Re Sepolto
    ReSepolto
    Buried King
    Kharzul
    Vulkarn
    Akane
    Codamozza`)) expect(nomeNo(n), n).toBe('nome_riservato');
  // un capo o un personaggio nuovo è riservato da solo, in italiano; in inglese e per chi sta nel villaggio questa prova dice che cosa aggiungere a dati/nomi-riservati.json
  const inglese = nomiEn as unknown as Record<string, string>; for (const m of MOSTRI.values()) if (['elite', 'capo', 'boss_dungeon'].includes(m.tipo)) for (const n of [m.nome, m.nome.split(',')[0]!, inglese[m.nome]!.split(',')[0]!]) expect(riservato(n), n).toBe(true);
  for (const chi of Object.keys(it.parla_con) as (keyof typeof it.png)[]) for (const t of [it, en]) expect(riservato(t.png[chi]), t.png[chi]).toBe(true);
});

test('le parole dei dati sono scritte bene e quelle innocue servono davvero', async () => {
  const p = (await import('../../../dati/parole-offensive.json', { with: { type: 'json' } })).default;
  for (const l of [p.dentro, p.inizio, p.intere, p.soloNomi.dentro, p.soloNomi.inizio, p.soloNomi.intere, p.frasi, p.innocue, p.pezzi]) expect(new Set(l).size).toBe(l.length);
  for (const w of [...p.dentro, ...p.inizio, ...p.intere, ...p.frasi]) expect(tuttoCoperto(w), w).toBe(true); for (const w of [...p.soloNomi.dentro, ...p.soloNomi.inizio, ...p.soloNomi.intere]) { expect(offende(w), w).toBe(true); expect(copri(w), w).toBe(w); }
  for (const w of p.innocue) expect(offende(w.replace('*', '')), w).toBe(false);
});

test('non pesa: mille persone che scrivono insieme, e nessun testo cattivo lo fa rallentare', () => {
  const frasi = ['ciao, qualcuno per la cripta? serve cura 20+', 'vendo spada +7 100k, sussurratemi', 'ma che c4zz0 di drop', 'il c a z z o', 'anyone for the crypt? need a healer', 'ùàèìò '.repeat(33), 'x'.repeat(200)]; for (const f of frasi) copri(f);
  const misura = (l: string[], giri: number) => { const t = performance.now(); for (let i = 0; i < giri; i++) copri(l[i % l.length]!); return (performance.now() - t) / giri; };
  const media = Math.min(misura(frasi, 5000), misura(frasi, 5000)); expect(media).toBeLessThan(0.5);
  for (const brutto of ['k', 's', 'ka', 'z', 'cazz ', 'n i g g ', 'f u c ', '1', '!1', '@$', 'a.', 'c a z ', '\u0301', '🅰']) expect(misura([brutto.repeat(200).slice(0, 200)], 20), brutto).toBeLessThan(20);
});
