import { Injectable } from '@nestjs/common';
import type { Meta } from '@caderneta/shared';
import { CategoriasService } from '../categorias/categorias.service.js';
import { intervaloDoMes } from '../comum/datas.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class MetasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly categorias: CategoriasService,
  ) {}

  /** Metas do mês com quanto já foi gasto em cada categoria. */
  async listar(usuarioId: string, mes: string) {
    const { inicio, fim } = intervaloDoMes(mes);
    const [metas, gastos] = await Promise.all([
      this.prisma.meta.findMany({
        where: { usuarioId, mes },
        include: { categoria: { select: { nome: true } } },
      }),
      this.prisma.transacao.groupBy({
        by: ['categoriaId'],
        where: { usuarioId, confirmada: true, data: { gte: inicio, lt: fim } },
        _sum: { valorCentavos: true },
      }),
    ]);
    const gastoPorCategoria = new Map(
      gastos.map((g) => [g.categoriaId, g._sum.valorCentavos ?? 0]),
    );

    return metas.map((meta) => ({
      categoriaId: meta.categoriaId,
      categoria: meta.categoria.nome,
      mes: meta.mes,
      limiteCentavos: meta.limiteCentavos,
      gastoCentavos: gastoPorCategoria.get(meta.categoriaId) ?? 0,
    }));
  }

  async definir(usuarioId: string, meta: Meta) {
    await this.categorias.garantirAcesso(usuarioId, meta.categoriaId);
    return this.prisma.meta.upsert({
      where: {
        usuarioId_categoriaId_mes: { usuarioId, categoriaId: meta.categoriaId, mes: meta.mes },
      },
      create: { usuarioId, ...meta },
      update: { limiteCentavos: meta.limiteCentavos },
    });
  }
}
