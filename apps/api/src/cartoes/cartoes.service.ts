import { Injectable, NotFoundException } from '@nestjs/common';
import type { Cartao as CartaoDto, NovoCartao } from '@caderneta/shared';
import type { Cartao } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

const paraDto = (c: Cartao): CartaoDto => ({
  id: c.id,
  apelido: c.apelido,
  banco: c.banco,
  finalCartao: c.finalCartao,
  diaFechamento: c.diaFechamento,
  diaVencimento: c.diaVencimento,
  limiteCentavos: c.limiteCentavos ?? undefined,
});

@Injectable()
export class CartoesService {
  constructor(private readonly prisma: PrismaService) {}

  async listar(usuarioId: string): Promise<CartaoDto[]> {
    const cartoes = await this.prisma.cartao.findMany({
      where: { usuarioId },
      orderBy: { criadoEm: 'asc' },
    });
    return cartoes.map(paraDto);
  }

  async criar(usuarioId: string, dados: NovoCartao): Promise<CartaoDto> {
    return paraDto(await this.prisma.cartao.create({ data: { ...dados, usuarioId } }));
  }

  async remover(usuarioId: string, id: string): Promise<void> {
    await this.garantirDono(usuarioId, id);
    await this.prisma.cartao.delete({ where: { id } });
  }

  /** Usado pelos outros módulos para não deixar alguém mexer no cartão de outra pessoa. */
  async garantirDono(usuarioId: string, cartaoId: string): Promise<Cartao> {
    const cartao = await this.prisma.cartao.findFirst({ where: { id: cartaoId, usuarioId } });
    if (!cartao) throw new NotFoundException('Cartão não encontrado');
    return cartao;
  }
}
