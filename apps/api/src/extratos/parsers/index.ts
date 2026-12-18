import type { FormatoExtrato } from '@caderneta/shared';
import { CsvParser } from './csv.parser.js';
import { OfxParser } from './ofx.parser.js';
import type { ParserExtrato } from './parser.js';
import { PdfParser } from './pdf.parser.js';

const PARSERS: Record<FormatoExtrato, ParserExtrato> = {
  csv: new CsvParser(),
  ofx: new OfxParser(),
  pdf: new PdfParser(),
};

export function parserPara(formato: FormatoExtrato): ParserExtrato {
  return PARSERS[formato];
}

/** Descobre o formato pela extensão do arquivo (e, na dúvida, pelo conteúdo). */
export function detectarFormato(nomeArquivo: string, inicio: Buffer): FormatoExtrato | null {
  const extensao = nomeArquivo.toLowerCase().split('.').pop();
  if (extensao === 'csv' || extensao === 'ofx' || extensao === 'pdf') return extensao;
  if (inicio.subarray(0, 4).toString('latin1') === '%PDF') return 'pdf';
  if (/OFXHEADER|<OFX>/i.test(inicio.subarray(0, 300).toString('latin1'))) return 'ofx';
  return null;
}

export * from './parser.js';
