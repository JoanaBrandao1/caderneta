import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import {
  filtroTransacoesSchema,
  idSchema,
  novaTransacaoSchema,
  type FiltroTransacoes,
  type NovaTransacao,
} from '@caderneta/shared';
import { UsuarioId } from '../comum/auth.decorators.js';
import { TransacoesService } from './transacoes.service.js';

const atualizacaoSchema = z.object({
  descricao: z.string().trim().min(1).max(140).optional(),
  categoriaId: idSchema.nullable().optional(),
});

@ApiTags('transações')
@ApiBearerAuth()
@Controller('transacoes')
export class TransacoesController {
  constructor(private readonly transacoes: TransacoesService) {}

  @Get()
  listar(
    @UsuarioId() usuarioId: string,
    @Query({ schema: filtroTransacoesSchema }) filtro: FiltroTransacoes,
  ) {
    return this.transacoes.listar(usuarioId, filtro);
  }

  @Post()
  criar(
    @UsuarioId() usuarioId: string,
    @Body({ schema: novaTransacaoSchema }) dados: NovaTransacao,
  ) {
    return this.transacoes.criar(usuarioId, dados);
  }

  @Patch(':id')
  atualizar(
    @UsuarioId() usuarioId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: atualizacaoSchema }) dados: z.infer<typeof atualizacaoSchema>,
  ) {
    return this.transacoes.atualizar(usuarioId, id, dados);
  }

  @Delete(':id')
  @HttpCode(204)
  remover(@UsuarioId() usuarioId: string, @Param('id', { schema: idSchema }) id: string) {
    return this.transacoes.remover(usuarioId, id);
  }
}
