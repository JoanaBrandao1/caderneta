import { createHash } from 'node:crypto';
import { detectarParcela, limparDescricao, normalizarParaBusca } from '@caderneta/shared';
import type { LancamentoBruto } from './parsers/parser.js';

export interface Regra {
  contem: string;
  categoriaId: string;
}

export interface LancamentoPreparado {
  data: string;
  descricaoOriginal: string;
  descricao: string;
  valorCentavos: number;
  parcelaAtual: number | null;
  totalParcelas: number | null;
  categoriaId: string | null;
  hash: string;
}

/**
 * Impressão digital de uma compra. A "ocorrência" diferencia duas compras idênticas
 * no mesmo dia (dois cafés de R$ 6,00 na mesma padaria), que são legítimas.
 */
export function calcularHash(lancamento: LancamentoBruto, ocorrencia: number): string {
  const chave = [
    lancamento.data,
    lancamento.valorCentavos,
    normalizarParaBusca(lancamento.descricao),
    ocorrencia,
  ].join('|');
  return createHash('sha256').update(chave).digest('hex');
}

/** Aplica as regras do usuário. Se mais de uma bater, vence a mais específica (texto mais longo). */
export function categorizar(descricao: string, regras: readonly Regra[]): string | null {
  const alvo = normalizarParaBusca(descricao);
  let melhor: Regra | null = null;
  for (const regra of regras) {
    if (alvo.includes(regra.contem) && (!melhor || regra.contem.length > melhor.contem.length))
      melhor = regra;
  }
  return melhor?.categoriaId ?? null;
}

/**
 * Pipeline da importação: detecta parcela → limpa descrição → categoriza → deduplica.
 * Função pura (sem banco), por isso é fácil de testar.
 */
export function prepararLancamentos(
  brutos: readonly LancamentoBruto[],
  regras: readonly Regra[],
  hashesExistentes: ReadonlySet<string>,
): { novos: LancamentoPreparado[]; duplicados: number } {
  const ocorrencias = new Map<string, number>();
  const novos: LancamentoPreparado[] = [];
  let duplicados = 0;

  for (const bruto of brutos) {
    const chaveBase = `${bruto.data}|${bruto.valorCentavos}|${normalizarParaBusca(bruto.descricao)}`;
    const ocorrencia = (ocorrencias.get(chaveBase) ?? 0) + 1;
    ocorrencias.set(chaveBase, ocorrencia);

    const hash = calcularHash(bruto, ocorrencia);
    if (hashesExistentes.has(hash)) {
      duplicados++;
      continue;
    }

    const parcela = detectarParcela(bruto.descricao);
    const descricao = limparDescricao(parcela?.descricao ?? bruto.descricao);

    novos.push({
      data: bruto.data,
      descricaoOriginal: bruto.descricao,
      descricao,
      valorCentavos: bruto.valorCentavos,
      parcelaAtual: parcela?.atual ?? null,
      totalParcelas: parcela?.total ?? null,
      categoriaId: categorizar(bruto.descricao, regras),
      hash,
    });
  }

  return { novos, duplicados };
}

/** Mês de referência do extrato = mês que mais aparece nas compras. */
export function mesMaisFrequente(datas: readonly string[]): string | null {
  const contagem = new Map<string, number>();
  for (const data of datas)
    contagem.set(data.slice(0, 7), (contagem.get(data.slice(0, 7)) ?? 0) + 1);
  let melhor: string | null = null;
  for (const [mes, total] of contagem)
    if (!melhor || total > (contagem.get(melhor) ?? 0)) melhor = mes;
  return melhor;
}
