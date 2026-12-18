import type { FormatoExtrato } from '@caderneta/shared';

/** Uma linha do extrato, já em formato neutro (antes de limpar, categorizar e deduplicar). */
export interface LancamentoBruto {
  /** "2026-12-17" */
  data: string;
  descricao: string;
  /** Positivo = gasto, negativo = estorno/crédito. */
  valorCentavos: number;
}

/**
 * Cada formato (e, se precisar, cada banco) tem um parser.
 * Para suportar um banco novo, crie uma classe que implemente esta interface
 * e registre em `parsers/index.ts` (padrão Strategy).
 */
export interface ParserExtrato {
  readonly formato: FormatoExtrato;
  ler(conteudo: Buffer): LancamentoBruto[];
}

export class ErroLeituraExtrato extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = 'ErroLeituraExtrato';
  }
}

/** Linhas de pagamento da fatura não são gastos: ficam de fora. */
export function ehPagamentoDeFatura(descricao: string): boolean {
  return /PAGAMENTO\s+(RECEBIDO|EFETUADO|DE FATURA)|PAGTO\s+FATURA/i.test(descricao);
}

/** Aceita "2026-12-17", "17/12/2026" e "17/12/26". */
export function normalizarData(texto: string): string {
  const limpo = texto.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(limpo)) return limpo.slice(0, 10);

  const br = /^(\d{2})\/(\d{2})\/(\d{2}|\d{4})$/.exec(limpo);
  if (br) {
    const [, dia, mes, ano] = br as unknown as [string, string, string, string];
    return `${ano.length === 2 ? `20${ano}` : ano}-${mes}-${dia}`;
  }
  throw new ErroLeituraExtrato(`Data em formato desconhecido: "${texto}"`);
}
