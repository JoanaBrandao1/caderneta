import { parse } from 'csv-parse/sync';
import { paraCentavos } from '@caderneta/shared';
import {
  ErroLeituraExtrato,
  ehPagamentoDeFatura,
  normalizarData,
  type LancamentoBruto,
  type ParserExtrato,
} from './parser.js';

// Nomes de coluna que aparecem nos CSVs dos bancos (ex.: Nubank exporta "date,title,amount").
const COLUNAS = {
  data: ['date', 'data', 'data compra', 'data de compra'],
  descricao: [
    'title',
    'descricao',
    'descrição',
    'description',
    'estabelecimento',
    'lancamento',
    'lançamento',
    'historico',
    'histórico',
  ],
  valor: ['amount', 'valor', 'valor (r$)', 'valor em r$'],
};

const achar = (cabecalho: string[], opcoes: string[]) =>
  cabecalho.findIndex((coluna) => opcoes.includes(coluna.trim().toLowerCase()));

/**
 * CSV genérico de fatura: detecta as colunas pelo cabeçalho e o separador (vírgula ou ponto e vírgula).
 * Convenção dos CSVs de fatura: valor positivo = compra, negativo = estorno/pagamento.
 */
export class CsvParser implements ParserExtrato {
  readonly formato = 'csv' as const;

  ler(conteudo: Buffer): LancamentoBruto[] {
    const texto = conteudo.toString('utf8').replace(/^\uFEFF/, '');
    const primeiraLinha = texto.split(/\r?\n/, 1)[0] ?? '';
    const delimiter = primeiraLinha.split(';').length > primeiraLinha.split(',').length ? ';' : ',';

    const linhas = parse(texto, {
      delimiter,
      skip_empty_lines: true,
      trim: true,
      relax_column_count: true,
    }) as string[][];
    const [cabecalho, ...dados] = linhas;
    if (!cabecalho) throw new ErroLeituraExtrato('O arquivo está vazio');

    const iData = achar(cabecalho, COLUNAS.data);
    const iDescricao = achar(cabecalho, COLUNAS.descricao);
    const iValor = achar(cabecalho, COLUNAS.valor);
    if (iData < 0 || iDescricao < 0 || iValor < 0) {
      throw new ErroLeituraExtrato(
        'Não encontrei as colunas de data, descrição e valor. Cabeçalho lido: ' +
          cabecalho.join(delimiter),
      );
    }

    return dados
      .map((linha) => ({
        data: normalizarData(linha[iData] ?? ''),
        descricao: (linha[iDescricao] ?? '').trim(),
        valorCentavos: paraCentavos(linha[iValor] ?? ''),
      }))
      .filter((l) => l.descricao && l.valorCentavos !== 0 && !ehPagamentoDeFatura(l.descricao));
  }
}
