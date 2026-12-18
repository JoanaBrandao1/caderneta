import { Body, Controller, Get, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { novaCategoriaSchema, novaRegraSchema, type NovaRegra } from '@caderneta/shared';
import { UsuarioId } from '../comum/auth.decorators.js';
import { CategoriasService } from './categorias.service.js';

@ApiTags('categorias')
@ApiBearerAuth()
@Controller('categorias')
export class CategoriasController {
  constructor(private readonly categorias: CategoriasService) {}

  @Get()
  listar(@UsuarioId() usuarioId: string) {
    return this.categorias.listar(usuarioId);
  }

  @Post()
  criar(
    @UsuarioId() usuarioId: string,
    @Body({ schema: novaCategoriaSchema }) dados: { nome: string; cor?: string },
  ) {
    return this.categorias.criar(usuarioId, dados);
  }

  @Get('regras')
  listarRegras(@UsuarioId() usuarioId: string) {
    return this.categorias.listarRegras(usuarioId);
  }

  @Put('regras')
  salvarRegra(@UsuarioId() usuarioId: string, @Body({ schema: novaRegraSchema }) regra: NovaRegra) {
    return this.categorias.salvarRegra(usuarioId, regra);
  }
}
