import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { mesSchema } from '@caderneta/shared';
import { UsuarioId } from '../comum/auth.decorators.js';
import { RelatoriosService } from './relatorios.service.js';

@ApiTags('relatórios')
@ApiBearerAuth()
@Controller('relatorios')
export class RelatoriosController {
  constructor(private readonly relatorios: RelatoriosService) {}

  /** GET /relatorios/resumo?mes=2026-12 */
  @Get('resumo')
  resumo(@UsuarioId() usuarioId: string, @Query('mes', { schema: mesSchema }) mes: string) {
    return this.relatorios.resumoMes(usuarioId, mes);
  }
}
