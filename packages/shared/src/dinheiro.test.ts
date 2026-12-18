import { describe, expect, it } from 'vitest';
import { formatarReais, paraCentavos, percentual, somar } from './dinheiro.js';

describe('paraCentavos', () => {
  it.each([
    ['1.234,56', 123456],
    ['287,40', 28740],
    ['-23,50', -2350],
    ['R$ 10,00', 1000],
    ['1234.56', 123456],
    ['-23.5', -2350],
    ['1,234.56', 123456],
    ['1.234', 123400],
    ['(45,00)', -4500],
    ['0,1', 10],
  ])('converte "%s" em %i centavos', (entrada, esperado) => {
    expect(paraCentavos(entrada)).toBe(esperado);
  });

  it('converte número sem erro de ponto flutuante', () => {
    expect(paraCentavos(0.1 + 0.2)).toBe(30);
  });

  it('recusa texto que não é valor', () => {
    expect(() => paraCentavos('abc')).toThrow();
    expect(() => paraCentavos('')).toThrow();
  });
});

describe('formatarReais', () => {
  it('formata em reais', () => {
    expect(formatarReais(438217)).toBe('R$ 4.382,17');
    expect(formatarReais(-2350, { simbolo: false })).toBe('-23,50');
  });
});

describe('somar e percentual', () => {
  it('soma centavos e calcula percentual com uma casa', () => {
    expect(somar([112000, 86400, 74217, 64000, 58600, 43000])).toBe(438217);
    expect(percentual(86400, 438217)).toBe(19.7);
    expect(percentual(1, 0)).toBe(0);
  });
});
