import { Body, Controller, Delete, Get, HttpCode, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { idSchema, novoCartaoSchema, type NovoCartao } from '@caderneta/shared';
import { UsuarioId } from '../comum/auth.decorators.js';
import { CartoesService } from './cartoes.service.js';

@ApiTags('cartões')
@ApiBearerAuth()
@Controller('cartoes')
export class CartoesController {
  constructor(private readonly cartoes: CartoesService) {}

  @Get()
  listar(@UsuarioId() usuarioId: string) {
    return this.cartoes.listar(usuarioId);
  }

  @Post()
  criar(@UsuarioId() usuarioId: string, @Body({ schema: novoCartaoSchema }) dados: NovoCartao) {
    return this.cartoes.criar(usuarioId, dados);
  }

  @Delete(':id')
  @HttpCode(204)
  remover(@UsuarioId() usuarioId: string, @Param('id', { schema: idSchema }) id: string) {
    return this.cartoes.remover(usuarioId, id);
  }
}
