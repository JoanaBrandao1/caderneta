import { describe, expect, it } from 'vitest';
import { detectarParcela } from './parcelas.js';
import { limparDescricao, normalizarParaBusca } from './descricao.js';

describe('detectarParcela', () => {
  it.each([
    ['LOJA ELETRO PARC 03/10', { atual: 3, total: 10, descricao: 'LOJA ELETRO' }],
    ['CURSO ONLINE PARCELA 1/6', { atual: 1, total: 6, descricao: 'CURSO ONLINE' }],
    ['Móveis Casa - Parcela 2 de 12', { atual: 2, total: 12, descricao: 'Móveis Casa' }],
    ['MAGAZINE 04/05', { atual: 4, total: 5, descricao: 'MAGAZINE' }],
  ])('detecta parcela em "%s"', (entrada, esperado) => {
    expect(detectarParcela(entrada)).toEqual(esperado);
  });

  it.each(['SUPERMERCADO VILA NOVA', 'PADARIA 24/7 ABERTA', 'PARC 11/10 INVALIDA'])(
    'retorna null para compra à vista: "%s"',
    (entrada) => {
      expect(detectarParcela(entrada)).toBeNull();
    },
  );
});

describe('limparDescricao', () => {
  it('deixa a descrição legível', () => {
    expect(limparDescricao('SUPERMERC VILA NOVA LTDA')).toBe('Supermerc Vila Nova');
    expect(limparDescricao('PAD ESTRELA*0012')).toBe('Pad Estrela');
    expect(limparDescricao('FARMACIA DA PRACA 44')).toBe('Farmacia da Praca');
  });
});

describe('normalizarParaBusca', () => {
  it('remove acentos e símbolos', () => {
    expect(normalizarParaBusca('Farmácia Central*44')).toBe('FARMACIA CENTRAL 44');
  });
});
