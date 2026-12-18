import { Module } from '@nestjs/common';
import { CategoriasModule } from '../categorias/categorias.module.js';
import { MetasController } from './metas.controller.js';
import { MetasService } from './metas.service.js';

@Module({
  imports: [CategoriasModule],
  controllers: [MetasController],
  providers: [MetasService],
})
export class MetasModule {}
