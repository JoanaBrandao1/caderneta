import type { Transacao as TransacaoDto } from '@caderneta/shared';
import type { Transacao } from '../generated/prisma/client.js';
import { paraDataIso } from './datas.js';

/** Converte a linha do banco no formato que o web e o app recebem. */
export function paraTransacaoDto(t: Transacao): TransacaoDto {
  return {
    id: t.id,
    cartaoId: t.cartaoId,
    extratoId: t.extratoId,
    data: paraDataIso(t.data),
    descricaoOriginal: t.descricaoOriginal,
    descricao: t.descricao,
    valorCentavos: t.valorCentavos,
    categoriaId: t.categoriaId,
    parcelaAtual: t.parcelaAtual,
    totalParcelas: t.totalParcelas,
  };
}
