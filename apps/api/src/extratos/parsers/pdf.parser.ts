import { ErroLeituraExtrato, type LancamentoBruto, type ParserExtrato } from './parser.js';

/**
 * PDF de fatura muda de banco para banco, então cada banco vai precisar de um adaptador
 * (extrair o texto com pdfjs-dist e aplicar as regras daquele layout).
 * Fica para a fase 5 do roadmap; por enquanto o upload de PDF responde com uma mensagem clara.
 */
export class PdfParser implements ParserExtrato {
  readonly formato = 'pdf' as const;

  ler(_conteudo: Buffer): LancamentoBruto[] {
    throw new ErroLeituraExtrato(
      'Leitura de PDF ainda não disponível. Exporte a fatura em CSV ou OFX.',
    );
  }
}
