import { randomUUID } from 'node:crypto';
import { InjectQueue } from '@nestjs/bullmq';
import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { Queue } from 'bullmq';
import {
  normalizarParaBusca,
  type Extrato as ExtratoDto,
  type RevisaoExtrato,
  type Transacao,
} from '@caderneta/shared';
import { CartoesService } from '../cartoes/cartoes.service.js';
import { deDataIso } from '../comum/datas.js';
import { paraTransacaoDto } from '../comum/mapeadores.js';
import type { Extrato } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ArmazenamentoService } from './armazenamento.service.js';
import { FILA_EXTRATOS, JOB_PROCESSAR } from './extratos.constants.js';
import { mesMaisFrequente, prepararLancamentos } from './importacao.js';
import { detectarFormato, ErroLeituraExtrato, parserPara } from './parsers/index.js';

export interface ArquivoRecebido {
  originalname: string;
  mimetype: string;
  buffer: Buffer;
}

const paraDto = (e: Extrato): ExtratoDto => ({
  id: e.id,
  cartaoId: e.cartaoId,
  nomeArquivo: e.nomeArquivo,
  formato: e.formato,
  status: e.status,
  mesReferencia: e.mesReferencia,
  totalLancamentos: e.totalLancamentos,
  duplicadosIgnorados: e.duplicadosIgnorados,
  totalCentavos: e.totalCentavos,
  erro: e.erro,
});

@Injectable()
export class ExtratosService {
  private readonly logger = new Logger(ExtratosService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cartoes: CartoesService,
    private readonly armazenamento: ArmazenamentoService,
    @InjectQueue(FILA_EXTRATOS) private readonly fila: Queue,
  ) {}

  /** Passo 1: recebe o arquivo, guarda no storage e coloca na fila. Responde na hora. */
  async enviar(usuarioId: string, cartaoId: string, arquivo: ArquivoRecebido): Promise<ExtratoDto> {
    await this.cartoes.garantirDono(usuarioId, cartaoId);

    const formato = detectarFormato(arquivo.originalname, arquivo.buffer);
    if (!formato) throw new BadRequestException('Formato não suportado. Envie CSV, OFX ou PDF.');

    const chaveArquivo = `${usuarioId}/${randomUUID()}.${formato}`;
    await this.armazenamento.salvar(chaveArquivo, arquivo.buffer, arquivo.mimetype);

    const extrato = await this.prisma.extrato.create({
      data: { usuarioId, cartaoId, nomeArquivo: arquivo.originalname, chaveArquivo, formato },
    });
    await this.fila.add(
      JOB_PROCESSAR,
      { extratoId: extrato.id },
      { attempts: 3, backoff: { type: 'exponential', delay: 2000 }, removeOnComplete: true },
    );
    return paraDto(extrato);
  }

  /** Passo 2 (no worker da fila): lê, limpa, categoriza, deduplica e deixa em revisão. */
  async processar(extratoId: string): Promise<void> {
    const extrato = await this.prisma.extrato.findUniqueOrThrow({ where: { id: extratoId } });

    try {
      const conteudo = await this.armazenamento.ler(extrato.chaveArquivo);
      const brutos = parserPara(extrato.formato).ler(conteudo);

      const [regras, existentes] = await Promise.all([
        this.prisma.regraCategoria.findMany({ where: { usuarioId: extrato.usuarioId } }),
        this.prisma.transacao.findMany({
          where: { cartaoId: extrato.cartaoId },
          select: { hash: true },
        }),
      ]);
      const { novos, duplicados } = prepararLancamentos(
        brutos,
        regras,
        new Set(existentes.map((t) => t.hash)),
      );

      await this.prisma.$transaction([
        this.prisma.transacao.createMany({
          data: novos.map((l) => ({
            ...l,
            data: deDataIso(l.data),
            usuarioId: extrato.usuarioId,
            cartaoId: extrato.cartaoId,
            extratoId: extrato.id,
            confirmada: false,
          })),
        }),
        this.prisma.extrato.update({
          where: { id: extrato.id },
          data: {
            status: 'em_revisao',
            mesReferencia: mesMaisFrequente(novos.map((l) => l.data)),
            totalLancamentos: novos.length,
            duplicadosIgnorados: duplicados,
            totalCentavos: novos.reduce((total, l) => total + l.valorCentavos, 0),
          },
        }),
      ]);
    } catch (erro) {
      const legivel = erro instanceof ErroLeituraExtrato;
      this.logger.error(
        `Falha ao processar extrato ${extratoId}`,
        erro instanceof Error ? erro.stack : erro,
      );
      await this.prisma.extrato.update({
        where: { id: extratoId },
        data: {
          status: 'erro',
          erro: legivel
            ? erro.message
            : 'Não foi possível ler o arquivo. Confira se é a fatura certa.',
        },
      });
      // Erro de leitura não melhora tentando de novo; erro de infraestrutura sim.
      if (!legivel) throw erro;
    }
  }

  async obter(usuarioId: string, id: string): Promise<ExtratoDto> {
    return paraDto(await this.garantirDono(usuarioId, id));
  }

  async lancamentos(usuarioId: string, id: string): Promise<Transacao[]> {
    await this.garantirDono(usuarioId, id);
    const transacoes = await this.prisma.transacao.findMany({
      where: { extratoId: id },
      orderBy: { data: 'desc' },
    });
    return transacoes.map(paraTransacaoDto);
  }

  /** Passo 3: o usuário revisou. Aplica os ajustes, cria regras e lança as compras. */
  async confirmar(usuarioId: string, id: string, revisao: RevisaoExtrato): Promise<ExtratoDto> {
    const extrato = await this.garantirDono(usuarioId, id);
    if (extrato.status !== 'em_revisao')
      throw new BadRequestException('Este extrato não está em revisão');

    const doExtrato = await this.prisma.transacao.findMany({ where: { extratoId: id } });
    const porId = new Map(doExtrato.map((t) => [t.id, t]));

    const atualizado = await this.prisma.$transaction(async (tx) => {
      for (const ajuste of revisao.ajustes) {
        const transacao = porId.get(ajuste.transacaoId);
        if (!transacao)
          throw new BadRequestException(
            `Lançamento ${ajuste.transacaoId} não pertence a este extrato`,
          );

        await tx.transacao.update({
          where: { id: transacao.id },
          data: { descricao: ajuste.descricao, categoriaId: ajuste.categoriaId },
        });

        if (revisao.lembrarEscolhas && ajuste.categoriaId) {
          const contem = normalizarParaBusca(ajuste.descricao ?? transacao.descricao);
          await tx.regraCategoria.upsert({
            where: { usuarioId_contem: { usuarioId, contem } },
            create: { usuarioId, contem, categoriaId: ajuste.categoriaId },
            update: { categoriaId: ajuste.categoriaId },
          });
        }
      }

      await tx.transacao.updateMany({ where: { extratoId: id }, data: { confirmada: true } });
      return tx.extrato.update({
        where: { id },
        data: { status: 'concluido', confirmadoEm: new Date() },
      });
    });

    return paraDto(atualizado);
  }

  /** Descarta o extrato inteiro (e as compras dele, por cascata). */
  async descartar(usuarioId: string, id: string): Promise<void> {
    const extrato = await this.garantirDono(usuarioId, id);
    await this.prisma.extrato.delete({ where: { id } });
    await this.armazenamento.remover(extrato.chaveArquivo).catch((erro: unknown) => {
      this.logger.warn(`Não consegui apagar ${extrato.chaveArquivo} do storage: ${String(erro)}`);
    });
  }

  private async garantirDono(usuarioId: string, id: string): Promise<Extrato> {
    const extrato = await this.prisma.extrato.findFirst({ where: { id, usuarioId } });
    if (!extrato) throw new NotFoundException('Extrato não encontrado');
    return extrato;
  }
}
