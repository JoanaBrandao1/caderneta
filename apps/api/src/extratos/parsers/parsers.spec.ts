import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CsvParser } from './csv.parser.js';
import { detectarFormato, normalizarData } from './index.js';
import { OfxParser } from './ofx.parser.js';
import { PdfParser } from './pdf.parser.js';

const fixture = (nome: string) =>
  readFileSync(join(import.meta.dirname, '../../../test/fixtures', nome));

describe('CsvParser', () => {
  it('lê o CSV do Nubank (vírgula, valor com ponto) e ignora o pagamento da fatura', () => {
    const lancamentos = new CsvParser().ler(fixture('exemplo-nubank.csv'));
    expect(lancamentos).toHaveLength(6);
    expect(lancamentos[0]).toEqual({
      data: '2026-12-17',
      descricao: 'SUPERMERC VILA NOVA LTDA',
      valorCentavos: 28740,
    });
    expect(lancamentos.at(-1)).toEqual({
      data: '2026-12-13',
      descricao: 'ESTORNO LOJA SAPATOS',
      valorCentavos: -14990,
    });
  });

  it('lê CSV com ponto e vírgula, data brasileira e valor com vírgula', () => {
    const lancamentos = new CsvParser().ler(fixture('exemplo-itau.csv'));
    expect(lancamentos).toEqual([
      { data: '2026-12-17', descricao: 'FARMACIA CENTRAL 44', valorCentavos: 6412 },
      { data: '2026-12-09', descricao: 'PG *JM COMERCIO', valorCentavos: 4500 },
      { data: '2026-12-12', descricao: 'CURSO ONLINE PARCELA 1/6', valorCentavos: 9800 },
    ]);
  });

  it('explica quando não acha as colunas', () => {
    expect(() => new CsvParser().ler(Buffer.from('a,b,c\n1,2,3'))).toThrow(/colunas/);
  });
});

describe('OfxParser', () => {
  it('lê o OFX, inverte o sinal (compra vira positivo) e ignora o pagamento', () => {
    const lancamentos = new OfxParser().ler(fixture('exemplo.ofx'));
    expect(lancamentos).toEqual([
      { data: '2026-12-17', descricao: 'SUPERMERC VILA NOVA LTDA', valorCentavos: 28740 },
      { data: '2026-12-15', descricao: 'LOJA ELETRO PARC 03/10', valorCentavos: 18990 },
      { data: '2026-12-13', descricao: 'ESTORNO LOJA SAPATOS', valorCentavos: -14990 },
    ]);
  });
});

describe('PdfParser', () => {
  it('avisa que PDF ainda não é suportado', () => {
    expect(() => new PdfParser().ler(Buffer.from('%PDF-1.7'))).toThrow(/CSV ou OFX/);
  });
});

describe('detectarFormato e normalizarData', () => {
  it('detecta pelo nome e pelo conteúdo', () => {
    expect(detectarFormato('fatura.OFX', Buffer.from(''))).toBe('ofx');
    expect(detectarFormato('arquivo', Buffer.from('%PDF-1.7'))).toBe('pdf');
    expect(detectarFormato('arquivo', Buffer.from('OFXHEADER:100'))).toBe('ofx');
    expect(detectarFormato('foto.png', Buffer.from('xx'))).toBeNull();
  });

  it('normaliza datas', () => {
    expect(normalizarData('17/12/2026')).toBe('2026-12-17');
    expect(normalizarData('17/12/26')).toBe('2026-12-17');
    expect(normalizarData('2026-12-17T10:00:00')).toBe('2026-12-17');
    expect(() => normalizarData('dezembro')).toThrow();
  });
});
