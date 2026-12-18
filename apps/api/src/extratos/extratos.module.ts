import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { CartoesModule } from '../cartoes/cartoes.module.js';
import { ArmazenamentoService } from './armazenamento.service.js';
import { FILA_EXTRATOS } from './extratos.constants.js';
import { ExtratosController } from './extratos.controller.js';
import { ExtratosProcessor } from './extratos.processor.js';
import { ExtratosService } from './extratos.service.js';

@Module({
  imports: [CartoesModule, BullModule.registerQueue({ name: FILA_EXTRATOS })],
  controllers: [ExtratosController],
  providers: [ExtratosService, ExtratosProcessor, ArmazenamentoService],
})
export class ExtratosModule {}
