import { randomUUID } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import type { FiltroTransacoes, NovaTransacao, Pagina, Transacao } from '@caderneta/shared';
import { CartoesService } from '../cartoes/cartoes.service.js';
import { CategoriasService } from '../categorias/categorias.service.js';
import { deDataIso, intervaloDoMes } from '../comum/datas.js';
import { paraTransacaoDto } from '../comum/mapeadores.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class TransacoesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cartoes: CartoesService,
    private readonly categorias: CategoriasService,
  ) {}

  async listar(usuarioId: string, filtro: FiltroTransacoes): Promise<Pagina<Transacao>> {
    const where: Prisma.TransacaoWhereInput = { usuarioId, confirmada: true };
    if (filtro.mes) {
      const { inicio, fim } = intervaloDoMes(filtro.mes);
      where.data = { gte: inicio, lt: fim };
    }
    if (filtro.cartaoId) where.cartaoId = filtro.cartaoId;
    if (filtro.categoriaId) where.categoriaId = filtro.categoriaId;
    if (filtro.semCategoria) where.categoriaId = null;

    const [itens, total] = await this.prisma.$transaction([
      this.prisma.transacao.findMany({
        where,
        orderBy: [{ data: 'desc' }, { criadoEm: 'desc' }],
        skip: (filtro.pagina - 1) * filtro.porPagina,
        take: filtro.porPagina,
      }),
      this.prisma.transacao.count({ where }),
    ]);

    return {
      itens: itens.map(paraTransacaoDto),
      total,
      pagina: filtro.pagina,
      porPagina: filtro.porPagina,
    };
  }

  /** Lançamento manual (gasto que não veio de extrato). */
  async criar(usuarioId: string, dados: NovaTransacao): Promise<Transacao> {
    await this.cartoes.garantirDono(usuarioId, dados.cartaoId);
    if (dados.categoriaId) await this.categorias.garantirAcesso(usuarioId, dados.categoriaId);

    const transacao = await this.prisma.transacao.create({
      data: {
        usuarioId,
        cartaoId: dados.cartaoId,
        data: deDataIso(dados.data),
        descricaoOriginal: dados.descricao,
        descricao: dados.descricao,
        valorCentavos: dados.valorCentavos,
        categoriaId: dados.categoriaId ?? null,
        hash: `manual:${randomUUID()}`,
      },
    });
    return paraTransacaoDto(transacao);
  }

  async atualizar(
    usuarioId: string,
    id: string,
    dados: { descricao?: string; categoriaId?: string | null },
  ): Promise<Transacao> {
    await this.garantirDono(usuarioId, id);
    if (dados.categoriaId) await this.categorias.garantirAcesso(usuarioId, dados.categoriaId);
    return paraTransacaoDto(await this.prisma.transacao.update({ where: { id }, data: dados }));
  }

  async remover(usuarioId: string, id: string): Promise<void> {
    await this.garantirDono(usuarioId, id);
    await this.prisma.transacao.delete({ where: { id } });
  }

  private async garantirDono(usuarioId: string, id: string) {
    const transacao = await this.prisma.transacao.findFirst({ where: { id, usuarioId } });
    if (!transacao) throw new NotFoundException('Lançamento não encontrado');
    return transacao;
  }
}
