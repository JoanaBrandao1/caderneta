import { Body, Controller, Get, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { mesSchema, metaSchema, type Meta } from '@caderneta/shared';
import { UsuarioId } from '../comum/auth.decorators.js';
import { MetasService } from './metas.service.js';

@ApiTags('metas')
@ApiBearerAuth()
@Controller('metas')
export class MetasController {
  constructor(private readonly metas: MetasService) {}

  @Get()
  listar(@UsuarioId() usuarioId: string, @Query('mes', { schema: mesSchema }) mes: string) {
    return this.metas.listar(usuarioId, mes);
  }

  @Put()
  definir(@UsuarioId() usuarioId: string, @Body({ schema: metaSchema }) meta: Meta) {
    return this.metas.definir(usuarioId, meta);
  }
}
