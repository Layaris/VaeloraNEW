import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CATALOGO, RARI_CRIPTA, SIGILLO_CRIPTA } from '@vaelora/shared';
import { armaturaFine, bagaglio, fineDi } from './bagaglio.ts';

(globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= class { observe() {} disconnect() {} };
const { formaDi } = await import('../interfaccia/oggetti-ui.ts'), { nomeFigura } = await import('../interfaccia/icone-oggetti.ts');

const PUBBLICO = new URL('../../public', import.meta.url).pathname, CLASSI = ['guerriero', 'ninja', 'eclissario', 'sciamana'] as const;
const pezzi = (posto: string, classe: string) => [...CATALOGO.values()].filter((v) => v.posto === posto && v.classi?.includes(classe as never)).map((v) => v.id);

describe('bagaglio: i file di chi siede al fuoco', () => {
  it('esistono tutti, per ogni classe, corpo, arma e armatura del catalogo', () => {
    const manca = new Set<string>(); let prove = 0;
    for (const c of CLASSI) for (const corpo of ['m', 'f']) for (const [arma, armatura] of [[undefined, undefined], ...pezzi('arma', c).map((a) => [a, undefined]), ...pezzi('armatura', c).map((a) => [undefined, a])] as [string?, string?][])
      for (const f of [...bagaglio(c, corpo, arma, armatura), ...armaturaFine(c, corpo, armatura), fineDi(c, corpo)]) { prove++; if (!existsSync(PUBBLICO + f)) manca.add(f); }
    expect([...manca]).toEqual([]); expect(prove).toBeGreaterThan(1000);
  });
  it('i rari della Cripta portano il loro ferro e la loro corazza', () => {
    const f = bagaglio('guerriero', 'm', 'spadone_20_cripta', 'corazza_20_cripta'); expect(f).toContain('/modelli/armi/spadone_20_cripta.glb'); expect(f).toContain('/modelli/armature/guerriero_20_cripta.glb'); expect(f).toContain('/modelli/leggeri/personaggi/pesante_l1.glb');
    expect(bagaglio('guerriero', 'f', 'spada_20_cripta', 'corazza_20_cripta')).toContain('/modelli/armature/guerriera_20_cripta.glb');
  });
  it('con una serie che ha un modello suo non si scarica l’arma ricca, e quello di nascita solo se è in mano', () => {
    const P = '/modelli/leggeri/personaggi/', M = '/modelli/personaggi/guerriero_mosse_spadone.glb';
    const suo = bagaglio('guerriero', 'f', 'spadone_26', 'corazza_26'); expect(suo).toEqual(expect.arrayContaining(['/modelli/armi/spadone_26.glb', M])); for (const x of [`${P}spadone.glb`, `${P}sciabola.glb`, '/modelli/personaggi/guerriero_mosse.glb']) expect(suo).not.toContain(x);
    for (const a of [undefined, 'mano', 'spada_26']) expect(bagaglio('guerriero', 'm', a)).toEqual(expect.arrayContaining([`${P}sciabola.glb`, '/modelli/personaggi/guerriero_mosse.glb']));
    for (const a of [undefined, 'mano']) expect(bagaglio('ninja', 'm', a)).toEqual(expect.arrayContaining([`${P}pugnali.glb`, '/modelli/personaggi/guerriero_mosse_pugnali.glb']));
    for (const id of ['spadone_32', 'spadone_38']) { const f = bagaglio('guerriero', 'f', id); expect(f).toEqual(expect.arrayContaining([`${P}spadone.glb`, M])); expect(f.some((x) => /modelli\/armi/.test(x))).toBe(false); }
    expect(bagaglio('ninja', 'm', 'arco_15')).not.toContain(`${P}arco.glb`); expect(bagaglio('ninja', 'm', 'pugnali_15')).toContain(`${P}pugnali.glb`);
  });
  it('ogni serie ha i file suoi, dalla 32 in su solo la tinta', () => {
    expect(bagaglio('guerriero', 'm', 'spada_15', 'corazza_15')).toEqual(expect.arrayContaining(['/modelli/armi/spada_15.glb', '/modelli/armature/guerriero_15.glb']));
    expect(bagaglio('guerriero', 'm', 'spada_45', 'corazza_52').some((x) => /modelli\/arm/.test(x))).toBe(false);
  });
});

describe('icone dei rari della Cripta', () => {
  it('ognuno cerca la sua immagine, che esiste; il pezzo comune tiene la solita', () => {
    expect(RARI_CRIPTA.length).toBe(7);
    for (const id of RARI_CRIPTA) { const v = CATALOGO.get(id)!, nome = nomeFigura(formaDi(v)); expect(nome).toBe(`${v.tipo}_cripta`); expect(existsSync(`${PUBBLICO}/icone/oggetti/${nome}.webp`), nome).toBe(true); expect(nomeFigura(formaDi(CATALOGO.get(`${v.tipo}_20`)!))).toBe(v.tipo); }
    expect(nomeFigura(formaDi(CATALOGO.get(SIGILLO_CRIPTA)!))).toBe('sigillo_della_cripta');
  });
});
