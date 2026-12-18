import { Injectable } from '@nestjs/common';
import { percentual, type ResumoMes } from '@caderneta/shared';
import { diasNoMes, intervaloDoMes, mesAnterior, paraDataIso } from '../comum/datas.js';
import { paraTransacaoDto } from '../comum/mapeadores.js';
import { PrismaService } from '../prisma/prisma.service.js';

/** Semanas do mês do jeito que aparecem no dashboard: 1–7, 8–14, 15–21, 22–fim. */
const SEMANAS = [
  [1, 7],
  [8, 14],
  [15, 21],
  [22, 31],
] as const;

@Injectable()
export class RelatoriosService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Tudo que o dashboard precisa num único request.
   * Para o volume de uma pessoa (dezenas a centenas de compras por mês) agregar em memória é simples e rápido;
   * se crescer, dá para trocar por SQL com GROUP BY sem mudar o contrato.
   */
  async resumoMes(usuarioId: string, mes: string, hoje = new Date()): Promise<ResumoMes> {
    const { inicio, fim } = intervaloDoMes(mes);
    const anterior = intervaloDoMes(mesAnterior(mes));

    const [transacoes, totalAnterior, cartoes] = await Promise.all([
      this.prisma.transacao.findMany({
        where: { usuarioId, confirmada: true, data: { gte: inicio, lt: fim } },
        include: { categoria: { select: { nome: true } } },
      }),
      this.prisma.transacao.aggregate({
        where: { usuarioId, confirmada: true, data: { gte: anterior.inicio, lt: anterior.fim } },
        _sum: { valorCentavos: true },
      }),
      this.prisma.cartao.findMany({ where: { usuarioId } }),
    ]);

    const total = transacoes.reduce((soma, t) => soma + t.valorCentavos, 0);
    const totalMesAnterior = totalAnterior._sum.valorCentavos ?? 0;

    const mesAtual = paraDataIso(hoje).slice(0, 7) === mes;
    const diasContados = mesAtual ? hoje.getUTCDate() : diasNoMes(mes);

    const compras = transacoes.filter((t) => t.valorCentavos > 0);
    const maiorCompra = compras.reduce<(typeof compras)[number] | null>(
      (maior, t) => (!maior || t.valorCentavos > maior.valorCentavos ? t : maior),
      null,
    );

    // Parcelas que ainda vão cair nos próximos meses, a partir das parcelas lançadas neste mês.
    const parcelasFuturas = transacoes.reduce(
      (soma, t) =>
        t.parcelaAtual && t.totalParcelas
          ? soma + (t.totalParcelas - t.parcelaAtual) * t.valorCentavos
          : soma,
      0,
    );

    const porCategoriaMapa = new Map<string | null, { nome: string; total: number }>();
    for (const t of transacoes) {
      const atual = porCategoriaMapa.get(t.categoriaId) ?? {
        nome: t.categoria?.nome ?? 'Sem categoria',
        total: 0,
      };
      atual.total += t.valorCentavos;
      porCategoriaMapa.set(t.categoriaId, atual);
    }

    const porCartaoMapa = new Map<string, number>();
    for (const t of transacoes)
      porCartaoMapa.set(t.cartaoId, (porCartaoMapa.get(t.cartaoId) ?? 0) + t.valorCentavos);

    return {
      mes,
      totalCentavos: total,
      variacaoMesAnterior: totalMesAnterior
        ? percentual(total - totalMesAnterior, totalMesAnterior)
        : null,
      mediaDiariaCentavos: diasContados ? Math.round(total / diasContados) : 0,
      maiorCompra: maiorCompra ? paraTransacaoDto(maiorCompra) : null,
      quantidadeCompras: compras.length,
      parcelasFuturasCentavos: parcelasFuturas,
      porCategoria: [...porCategoriaMapa.entries()]
        .map(([categoriaId, { nome, total: totalCategoria }]) => ({
          categoriaId,
          nome,
          totalCentavos: totalCategoria,
          percentual: percentual(totalCategoria, total),
        }))
        .sort((a, b) => b.totalCentavos - a.totalCentavos),
      porSemana: SEMANAS.map(([diaInicio, diaFim]) => {
        const ultimoDia = Math.min(diaFim, diasNoMes(mes));
        return {
          inicio: `${mes}-${String(diaInicio).padStart(2, '0')}`,
          fim: `${mes}-${String(ultimoDia).padStart(2, '0')}`,
          totalCentavos: transacoes
            .filter((t) => {
              const dia = t.data.getUTCDate();
              return dia >= diaInicio && dia <= ultimoDia;
            })
            .reduce((soma, t) => soma + t.valorCentavos, 0),
        };
      }),
      cartoes: cartoes.map((c) => ({
        cartaoId: c.id,
        apelido: c.apelido,
        totalCentavos: porCartaoMapa.get(c.id) ?? 0,
        limiteCentavos: c.limiteCentavos,
      })),
    };
  }
}
