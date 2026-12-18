import { Injectable, NotFoundException, type OnApplicationBootstrap } from '@nestjs/common';
import {
  normalizarParaBusca,
  type Categoria as CategoriaDto,
  type NovaRegra,
} from '@caderneta/shared';
import { PrismaService } from '../prisma/prisma.service.js';

/** Categorias que todo usuário já encontra prontas. */
export const CATEGORIAS_PADRAO = [
  { nome: 'Mercado', cor: '#C6FF3D' },
  { nome: 'Alimentação', cor: '#F1F4EA' },
  { nome: 'Transporte', cor: '#7FA62A' },
  { nome: 'Casa', cor: '#9AA28F' },
  { nome: 'Lazer', cor: '#4E5A3C' },
  { nome: 'Saúde', cor: '#B8D98A' },
  { nome: 'Assinaturas', cor: '#5F6B4E' },
  { nome: 'Educação', cor: '#D9E8B0' },
  { nome: 'Vestuário', cor: '#8C9A6E' },
  { nome: 'Outros', cor: '#333A2B' },
];

@Injectable()
export class CategoriasService implements OnApplicationBootstrap {
  constructor(private readonly prisma: PrismaService) {}

  /** Cria as categorias padrão na primeira vez que a API sobe. */
  async onApplicationBootstrap() {
    const existentes = await this.prisma.categoria.count({ where: { usuarioId: null } });
    if (existentes === 0) await this.prisma.categoria.createMany({ data: CATEGORIAS_PADRAO });
  }

  async listar(usuarioId: string): Promise<CategoriaDto[]> {
    const categorias = await this.prisma.categoria.findMany({
      where: { OR: [{ usuarioId: null }, { usuarioId }] },
      orderBy: { nome: 'asc' },
    });
    return categorias.map((c) => ({
      id: c.id,
      nome: c.nome,
      cor: c.cor ?? undefined,
      padrao: c.usuarioId === null,
    }));
  }

  async criar(usuarioId: string, dados: { nome: string; cor?: string }) {
    return this.prisma.categoria.create({ data: { ...dados, usuarioId } });
  }

  async listarRegras(usuarioId: string) {
    return this.prisma.regraCategoria.findMany({
      where: { usuarioId },
      include: { categoria: { select: { nome: true } } },
      orderBy: { criadoEm: 'desc' },
    });
  }

  async salvarRegra(usuarioId: string, regra: NovaRegra) {
    await this.garantirAcesso(usuarioId, regra.categoriaId);
    const contem = normalizarParaBusca(regra.contem);
    return this.prisma.regraCategoria.upsert({
      where: { usuarioId_contem: { usuarioId, contem } },
      create: { usuarioId, contem, categoriaId: regra.categoriaId },
      update: { categoriaId: regra.categoriaId },
    });
  }

  async garantirAcesso(usuarioId: string, categoriaId: string) {
    const categoria = await this.prisma.categoria.findFirst({
      where: { id: categoriaId, OR: [{ usuarioId: null }, { usuarioId }] },
    });
    if (!categoria) throw new NotFoundException('Categoria não encontrada');
    return categoria;
  }
}
