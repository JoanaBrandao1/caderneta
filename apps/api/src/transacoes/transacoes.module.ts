import { Module } from '@nestjs/common';
import { CartoesModule } from '../cartoes/cartoes.module.js';
import { CategoriasModule } from '../categorias/categorias.module.js';
import { TransacoesController } from './transacoes.controller.js';
import { TransacoesService } from './transacoes.service.js';

@Module({
  imports: [CartoesModule, CategoriasModule],
  controllers: [TransacoesController],
  providers: [TransacoesService],
})
export class TransacoesModule {}
